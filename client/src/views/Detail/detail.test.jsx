import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import axios from "axios";
import Detail from "./detail";

jest.mock("axios", () => {
  const axios = jest.fn();
  axios.defaults = {};
  return { __esModule: true, default: axios };
});

const dog = {
  id: 1,
  name: "Affenpinscher",
  weight: { metric: "3 - 6" },
  height: { metric: "23 - 29" },
  image: { url: "https://cdn.test/affenpinscher.jpg" },
  temperament: "Stubborn, Curious",
  life_span: "10 - 12 years",
};

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={["/detail/1"]}>
      <Routes>
        <Route path="/detail/:id" element={<Detail />} />
        <Route path="/home" element={<p>Home</p>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  jest.spyOn(window, "alert").mockImplementation(() => {});
  jest.spyOn(console, "log").mockImplementation(() => {});
});

test("shows a loading indicator until the dog arrives", async () => {
  let resolveDog;
  axios.mockReturnValue(
    new Promise((resolve) => {
      resolveDog = resolve;
    })
  );

  renderDetail();

  expect(screen.getByRole("status")).toHaveTextContent("Loading dog...");

  await act(async () => resolveDog({ data: dog }));

  expect(screen.getByText("Name: Affenpinscher")).toBeInTheDocument();
  expect(screen.getByText("Weight: 3 - 6 kg")).toBeInTheDocument();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

test("shows an error message when the API is unreachable", async () => {
  axios.mockRejectedValue(new Error("Network Error"));

  renderDetail();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not load the dog. Please try again later."
  );
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

test("shows the server message when the dog does not exist", async () => {
  axios.mockRejectedValue({
    response: { status: 404, data: "Dog not found" },
  });

  renderDetail();

  expect(await screen.findByRole("alert")).toHaveTextContent("Dog not found");
});
