import axios from "axios";
export const ORDER = "ORDER";
export const FILTER_ORIGEN = "FILTER_ORIGEN";
export const FILTER_TEMPERAMENT = "FILTER_TEMPERAMENT";
export const PETICION_DOGS = "PETICION_DOGS";
export const LOAD_TEMPERAMENTS = "LOAD_TEMPERAMENTS";
export const CHANGE_PAGE = "CHANGE_PAGE";
export const SEARCH_NAME = "SEARCH_NAME";
export const COMBINED_FILTERS = "COMBINED_FILTERS";
export const DOGS_PENDING = "DOGS_PENDING";
export const DOGS_ERROR = "DOGS_ERROR";
export const TEMPERAMENTS_PENDING = "TEMPERAMENTS_PENDING";
export const TEMPERAMENTS_ERROR = "TEMPERAMENTS_ERROR";

axios.defaults.baseURL = process.env.REACT_APP_API_URL;

export const peticionDogs = () => {
  const endpoint = "/dogs";
  return (dispatch) => {
    dispatch({ type: DOGS_PENDING });
    axios(endpoint)
      .then(({ data }) => {
        return dispatch({
          type: PETICION_DOGS,
          payload: data,
        });
      })
      .catch(() => {
        return dispatch({
          type: DOGS_ERROR,
          payload: "Could not load the dogs. Please try again later.",
        });
      });
  };
};

export const loadTemperaments = () => {
  const endpoint = "/temperaments";
  return (dispatch, getState) => {
    if (getState().temperamentsLoading) {
      return;
    }
    dispatch({ type: TEMPERAMENTS_PENDING });
    axios(endpoint)
      .then(({ data }) => {
        return dispatch({
          type: LOAD_TEMPERAMENTS,
          payload: data,
        });
      })
      .catch(() => {
        return dispatch({
          type: TEMPERAMENTS_ERROR,
          payload: "Could not load the temperaments. Please try again later.",
        });
      });
  };
};

export const change_page = (page) => {
  return {
    type: CHANGE_PAGE,
    payload: page,
  };
};

export function combinedFilters(allFilters) {
  return {
    type: COMBINED_FILTERS,
    payload: allFilters,
  };
}

export function filterDogsTemperament(temperament) {
  return {
    type: FILTER_TEMPERAMENT,
    payload: temperament,
  };
}

export function filterDogsOrigen(origen) {
  return {
    type: FILTER_ORIGEN,
    payload: origen,
  };
}

export function orderDogs(ordenamiento) {
  return {
    type: ORDER,
    payload: ordenamiento,
  };
}

export const searchName = (name) => {
  const endpoint = `/dogs?name=${name}`;
  return (dispatch) => {
    dispatch({ type: DOGS_PENDING });
    axios(endpoint)
      .then(({ data }) => {
        return dispatch({
          type: SEARCH_NAME,
          payload: data,
        });
      })
      .catch((error) => {
        if (error.response?.status === 404) {
          return dispatch({
            type: SEARCH_NAME,
            payload: [],
          });
        }
        return dispatch({
          type: DOGS_ERROR,
          payload: "Could not search the dogs. Please try again later.",
        });
      });
  };
};
