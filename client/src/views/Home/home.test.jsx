import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { applyMiddleware, createStore } from "redux";
import thunk from "redux-thunk";
import axios from "axios";
import rootReducer from "../../redux/reducer";
import Home from "./home";

jest.mock("axios", () => {
  const axios = jest.fn();
  axios.defaults = {};
  return { __esModule: true, default: axios };
});

const dogs = [
  {
    id: 1,
    name: "Affenpinscher",
    weight: { metric: "3 - 6" },
    image: { url: "https://cdn.test/affenpinscher.jpg" },
    temperament: "Stubborn, Curious",
  },
  {
    id: 2,
    name: "Beagle",
    weight: { metric: "9 - 16" },
    image: { url: "https://cdn.test/beagle.jpg" },
    temperament: "Amiable, Gentle",
  },
];

const networkError = () => new Error("Network Error");

function renderHome() {
  const store = createStore(rootReducer, applyMiddleware(thunk));
  return render(
    <Provider store={store}>
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    </Provider>
  );
}

function mockApi({ search }) {
  axios.mockImplementation((endpoint) =>
    endpoint === "/dogs" ? Promise.resolve({ data: dogs }) : search(endpoint)
  );
}

function typeInSearch(value) {
  fireEvent.change(screen.getAllByRole("textbox")[0], { target: { value } });
}

test("shows a loading indicator until the dogs arrive", async () => {
  let resolveDogs;
  axios.mockReturnValue(
    new Promise((resolve) => {
      resolveDogs = resolve;
    })
  );

  renderHome();

  expect(screen.getByRole("status")).toHaveTextContent("Loading dogs...");
  expect(screen.queryByText("Dogs not found")).not.toBeInTheDocument();

  await act(async () => resolveDogs({ data: dogs }));

  expect(screen.getByText("Name: Affenpinscher")).toBeInTheDocument();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

test("shows an error message when the API is unreachable", async () => {
  axios.mockRejectedValue(networkError());

  renderHome();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not load the dogs. Please try again later."
  );
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(screen.queryByText("Dogs not found")).not.toBeInTheDocument();
});

test("shows an error message when the search by name hits a network error", async () => {
  mockApi({ search: () => Promise.reject(networkError()) });
  renderHome();
  await screen.findByText("Name: Affenpinscher");

  typeInSearch("bea");

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not search the dogs. Please try again later."
  );
  expect(screen.queryByText("Name: Affenpinscher")).not.toBeInTheDocument();
});

test("filters show the loaded dogs again after a failed search", async () => {
  mockApi({ search: () => Promise.reject(networkError()) });
  renderHome();
  await screen.findByText("Name: Affenpinscher");
  typeInSearch("bea");
  await screen.findByRole("alert");

  const [, originFilter] = screen.getAllByRole("combobox");
  fireEvent.change(originFilter, { target: { value: "API" } });

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByText("Name: Affenpinscher")).toBeInTheDocument();
  expect(screen.getByText("Name: Beagle")).toBeInTheDocument();
});

test("keeps showing 'Dogs not found' when the search has no results", async () => {
  mockApi({
    search: () =>
      Promise.reject({ response: { status: 404, data: "Dog not found" } }),
  });
  renderHome();
  await screen.findByText("Name: Affenpinscher");

  typeInSearch("zzz");

  expect(await screen.findByText("Dogs not found")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

test("shows only the matching dogs once the search responds", async () => {
  let resolveSearch;
  mockApi({
    search: () =>
      new Promise((resolve) => {
        resolveSearch = resolve;
      }),
  });
  renderHome();
  await screen.findByText("Name: Affenpinscher");

  typeInSearch("bea");

  expect(screen.getByRole("status")).toHaveTextContent("Loading dogs...");

  await act(async () => resolveSearch({ data: [dogs[1]] }));

  expect(screen.getByText("Name: Beagle")).toBeInTheDocument();
  expect(screen.queryByText("Name: Affenpinscher")).not.toBeInTheDocument();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
