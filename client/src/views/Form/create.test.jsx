import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { applyMiddleware, createStore } from "redux";
import thunk from "redux-thunk";
import axios from "axios";
import rootReducer from "../../redux/reducer";
import Create from "./create";

jest.mock("axios", () => {
  const axios = jest.fn();
  axios.post = jest.fn();
  axios.defaults = {};
  return { __esModule: true, default: axios };
});

function renderCreate() {
  const store = createStore(rootReducer, applyMiddleware(thunk));
  return render(
    <Provider store={store}>
      <MemoryRouter>
        <Create />
      </MemoryRouter>
    </Provider>
  );
}

function fillValidBreed() {
  const change = (element, value) =>
    fireEvent.change(element, { target: { value } });
  const [name, image] = screen.getAllByRole("textbox");
  const minMaxValues = ["5", "10", "20", "30", "10", "14"];

  change(name, "Mestizo");
  screen
    .getAllByRole("spinbutton")
    .forEach((input, index) => change(input, minMaxValues[index]));
  change(image, "https://cdn.test/mestizo.jpg");
  change(screen.getByRole("combobox"), "Active");
}

beforeEach(() => {
  jest.spyOn(window, "alert").mockImplementation(() => {});
});

test("shows a loading indicator until the temperaments arrive", async () => {
  let resolveTemperaments;
  axios.mockReturnValue(
    new Promise((resolve) => {
      resolveTemperaments = resolve;
    })
  );

  renderCreate();

  expect(screen.getByRole("status")).toHaveTextContent(
    "Loading temperaments..."
  );

  await act(async () => resolveTemperaments({ data: ["Active", "Calm"] }));

  expect(screen.getByRole("option", { name: "Active" })).toBeInTheDocument();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

test("shows an error message when the temperaments cannot be loaded", async () => {
  axios.mockRejectedValue(new Error("Network Error"));

  renderCreate();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not load the temperaments. Please try again later."
  );
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

test("blocks a second submit while creating and shows an error message when the API is unreachable", async () => {
  axios.mockResolvedValue({ data: ["Active", "Calm"] });
  let rejectPost;
  axios.post.mockReturnValue(
    new Promise((resolve, reject) => {
      rejectPost = reject;
    })
  );
  renderCreate();
  await screen.findByRole("option", { name: "Active" });
  fillValidBreed();

  fireEvent.click(screen.getByRole("button", { name: "Add" }));

  expect(screen.getByRole("button", { name: "Adding..." })).toBeDisabled();

  await act(async () => rejectPost(new Error("Network Error")));

  expect(screen.getByRole("alert")).toHaveTextContent(
    "Could not create the breed. Please try again later."
  );
  expect(screen.getByRole("button", { name: "Add" })).toBeEnabled();
  expect(window.alert).not.toHaveBeenCalled();
});
