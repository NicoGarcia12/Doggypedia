import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import store from './redux/store';

jest.mock('axios', () => {
  const axios = () => Promise.resolve({ data: [] });
  axios.get = () => Promise.resolve({ data: [] });
  axios.post = () => Promise.resolve({ data: {} });
  axios.defaults = {};
  return { __esModule: true, default: axios };
});

test('renders the landing page with the link to enter the app', () => {
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </Provider>
  );

  expect(screen.getByRole('heading', { name: 'Welcome to the dogs page' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Enter' })).toHaveAttribute('href', '/home');
});
