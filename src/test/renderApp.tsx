import {ChakraProvider} from '@chakra-ui/react';
import {render} from '@testing-library/react';
import {HelmetProvider} from 'react-helmet-async';
import App from '../App';
import {system} from '../theme/system';

export const user = {id: 1, first_name: 'Eva', last_name: 'Nová', email: 'eva@example.test'};
export const task = {id: 42, key: 'ZEN00001', title: 'First task', description: null, done: false};

afterEach(() => window.history.replaceState(null, '', '/'));

export function renderApp(path: string) {
  window.history.replaceState(null, '', path);
  render(
    <HelmetProvider>
      <ChakraProvider value={system}>
        <App />
      </ChakraProvider>
    </HelmetProvider>
  );
}
