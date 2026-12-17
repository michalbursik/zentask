import {ChakraProvider} from '@chakra-ui/react';
import {act, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {HelmetProvider} from 'react-helmet-async';
import App from '../App';
import {initials} from '../pages/TaskList';
import {system} from '../theme/system';
import {authenticate} from './api';

const originalFetch = global.fetch;
const mockFetch = jest.fn();
const credentials = {email: 'martin@srpon.test', password: 'keyboard'};
const user = {id: 1, first_name: 'Eva', last_name: 'Nová', email: 'eva@example.test'};

function respond(status: number, body: unknown) {
  mockFetch.mockResolvedValueOnce({ok: status < 400, status, json: async () => body});
}

beforeEach(() => {
  global.fetch = mockFetch;
});

afterEach(() => {
  global.fetch = originalFetch;
  mockFetch.mockReset();
  window.history.replaceState(null, '', '/');
});

function renderApp(hash: string) {
  window.history.replaceState(null, '', hash);
  render(
    <HelmetProvider>
      <ChakraProvider value={system}>
        <App />
      </ChakraProvider>
    </HelmetProvider>
  );
}

async function fillRegistration() {
  for (const [label, value] of [
    [/First name$/, user.first_name],
    [/Last name$/, user.last_name],
    [/Email$/, user.email],
    [/Password$/, 'example password'],
  ] as const) {
    fireEvent.change(await screen.findByLabelText(label), {target: {value}});
  }
}

async function form(register = false) {
  respond(200, {user: null});
  renderApp(register ? '#/register' : '#/login');
  return screen.findByLabelText(/Email$/);
}

test('creates initials from both names', () => {
  expect(initials(' Martin ', 'Srpoň')).toBe('MS');
  expect(initials('eva', 'černá')).toBe('EČ');
});

test('rejects empty fields locally and retains input after a failed sign-in', async () => {
  const email = await form();
  const submit = screen.getByRole('button', {name: /Log in/});
  fireEvent.click(submit);
  expect(screen.getAllByText('The field is mandatory')).toHaveLength(2);
  await waitFor(() => expect(email).toHaveAccessibleDescription('The field is mandatory'));
  expect(mockFetch).toHaveBeenCalledTimes(1);
  fireEvent.change(email, {target: {value: 'eva@example.test'}});
  fireEvent.change(screen.getByLabelText(/Password$/), {target: {value: 'x'}});
  respond(422, {message: 'Invalid email or password.'});
  fireEvent.click(submit);
  expect(submit).toBeDisabled();
  expect(email).toHaveAttribute('readonly');
  expect(screen.getByLabelText(/Password$/)).toHaveAttribute('readonly');
  expect(await screen.findByText('Invalid email or password.')).toBeVisible();
  expect(email).toHaveValue('eva@example.test');
  expect(email).not.toHaveAttribute('readonly');
  expect(submit).toBeEnabled();
});

test.each([false, true])(
  'toggles password visibility without submitting (register=%s)',
  async (register) => {
    await form(register);
    const input = screen.getByLabelText(/Password$/);
    fireEvent.change(input, {target: {value: 'sample'}});
    fireEvent.click(screen.getByRole('button', {name: 'Show password'}));
    expect(input).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', {name: 'Hide password'}));
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveValue('sample');
    expect(screen.queryByRole('alert')).toBeNull();
  }
);

test('task status is labelled and remains read-only', async () => {
  respond(200, {user});
  respond(200, {
    todos: [
      {key: 'ZEN00001', title: 'First task', done: true},
      {key: 'ZEN00002', title: 'Next task', done: false},
    ],
  });
  renderApp('#/app');
  const done = await screen.findByRole('checkbox', {name: 'First task'});
  const open = screen.getByRole('checkbox', {name: 'Next task'});
  fireEvent.click(open);
  expect(open).not.toBeChecked();
  expect(done).toBeChecked();
  expect(mockFetch).toHaveBeenCalledTimes(2);
});

test('retries initialization, restores the session and redirects after logout', async () => {
  mockFetch.mockRejectedValueOnce(new Error('offline'));
  renderApp('#/login');
  const retry = await screen.findByRole('button', {name: 'Retry'});
  expect(screen.queryByLabelText(/Email$/)).toBeNull();
  respond(200, {user});
  respond(200, {todos: []});
  fireEvent.click(retry);
  await screen.findByText('You are amazing!');
  await waitFor(() => expect(window.location.hash).toBe('#/app'));
  respond(204, null);
  fireEvent.click(screen.getByText('Eva Nová'));
  fireEvent.click(screen.getByRole('button', {name: 'Log out'}));
  await screen.findByLabelText(/Email$/);
  await waitFor(() => expect(window.location.hash).toBe('#/login'));
  expect(mockFetch).toHaveBeenLastCalledWith(
    '/api/logout',
    expect.objectContaining({method: 'POST'})
  );
});

test.each([true, false])(
  'checks the session after losing the logout response (still signed in=%s)',
  async (signedIn) => {
    respond(200, {user});
    respond(200, {todos: []});
    renderApp('#/app');
    await screen.findByText('You are amazing!');
    mockFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    respond(200, {user: signedIn ? user : null});
    fireEvent.click(screen.getByText('Eva Nová'));
    fireEvent.click(screen.getByRole('button', {name: 'Log out'}));
    if (signedIn) {
      expect(await screen.findByRole('alert')).toHaveTextContent('Please try again');
      expect(screen.getByText('Hello Eva!')).toBeVisible();
    } else {
      await screen.findByLabelText(/Email$/);
      expect(screen.queryByText('Hello Eva!')).toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
    }
    expect(mockFetch.mock.calls.slice(2).map(([url]) => url)).toEqual([
      '/api/logout',
      '/api/session',
    ]);
  }
);

test('keeps the registration draft through a failed session refresh and retry', async () => {
  respond(200, {user: null});
  renderApp('#/register');
  await fillRegistration();
  mockFetch.mockRejectedValueOnce(new Error('offline'));
  fireEvent(document, new Event('visibilitychange'));
  const retry = await screen.findByRole('button', {name: 'Retry'});
  expect(screen.getByLabelText(/Email$/)).toHaveValue(user.email);
  respond(200, {user: null});
  fireEvent.click(retry);
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  expect(screen.getByLabelText(/Password$/)).toHaveValue('example password');
  respond(201, {user});
  respond(200, {todos: []});
  fireEvent.click(screen.getByRole('button', {name: 'Register'}));
  await screen.findByText('Hello Eva!');
  expect(screen.getByText(/signed in automatically/)).toBeVisible();
  await waitFor(() => expect(window.location.hash).toBe('#/app'));
});

test('only locks registration fields while awaiting validation', async () => {
  await form(true);
  await fillRegistration();
  const fields = [/First name$/, /Last name$/, /Email$/, /Password$/].map((label) =>
    screen.getByLabelText(label)
  );
  respond(422, {errors: {email: ['Email already taken.']}});
  fireEvent.click(screen.getByRole('button', {name: 'Register'}));
  for (const field of fields) expect(field).toHaveAttribute('readonly');
  await screen.findByText('Email already taken.');
  for (const field of fields) expect(field).not.toHaveAttribute('readonly');
});

test('reports the restored session when retrying after a lost registration response', async () => {
  respond(200, {user: null});
  renderApp('#/register');
  await fillRegistration();
  mockFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
  fireEvent.click(screen.getByRole('button', {name: 'Register'}));
  await screen.findByRole('alert');
  respond(409, {message: 'You are already signed in.'});
  respond(200, {user});
  respond(200, {todos: []});
  fireEvent.click(screen.getByRole('button', {name: 'Register'}));
  await screen.findByText('You are amazing!');
  expect(screen.getByRole('status')).toHaveTextContent('You were already signed in.');
});

test('keeps the current form during login even when the hash changes', async () => {
  const email = await form();
  fireEvent.change(email, {target: {value: user.email}});
  fireEvent.change(screen.getByLabelText(/Password$/), {target: {value: 'example password'}});
  let rejectLogin!: (error: Error) => void;
  mockFetch.mockReturnValueOnce(
    new Promise((_, reject) => {
      rejectLogin = reject;
    })
  );
  fireEvent.click(screen.getByRole('button', {name: 'Log in'}));
  expect(screen.queryByRole('link', {name: 'Register'})).toBeNull();
  window.history.replaceState(null, '', '#/register');
  fireEvent(window, new Event('hashchange'));
  await waitFor(() => expect(window.location.hash).toBe('#/login'));
  expect(screen.queryByLabelText(/First name$/)).toBeNull();
  await act(async () => rejectLogin(new Error('offline')));
  expect(screen.getByRole('link', {name: 'Register'})).toBeVisible();
  expect(screen.getByLabelText(/Email$/)).toHaveValue(user.email);

  // The server may have signed the user in before the response was lost.
  respond(409, {message: 'You are already signed in.'});
  respond(200, {user});
  respond(200, {todos: []});
  fireEvent.click(screen.getByRole('button', {name: 'Log in'}));
  expect(await screen.findByText('You were already signed in.')).toBeVisible();
  await waitFor(() => expect(window.location.hash).toBe('#/app'));
});

test('only reveals the demo answer for the demo login and never fills the password', async () => {
  const email = await form();
  expect(screen.queryByText('Reveal answer')).toBeNull();
  fireEvent.change(email, {target: {value: credentials.email.toUpperCase()}});
  fireEvent.click(screen.getByText('Reveal answer'));
  expect(screen.getByText('keyboard')).toBeVisible();
  expect(screen.getByLabelText(/Password$/)).toHaveValue('');
  fireEvent.change(email, {target: {value: 'another@example.test'}});
  expect(screen.queryByText('keyboard')).toBeNull();
});

test('never shows the riddle during registration', async () => {
  const email = await form(true);
  fireEvent.change(email, {target: {value: credentials.email}});
  expect(screen.queryByText('Reveal answer')).toBeNull();
});

test('refreshes CSRF once for a guest and does not retry a second 419', async () => {
  respond(419, {});
  respond(200, {user: null});
  respond(419, {});
  await expect(authenticate('login', credentials)).rejects.toMatchObject({status: 419});
  expect(mockFetch.mock.calls.map(([url]) => url)).toEqual([
    '/api/login',
    '/api/session',
    '/api/login',
  ]);
});

test('does not retry registration when a session already exists', async () => {
  respond(419, {});
  respond(200, {user: {id: 5}});
  await expect(authenticate('register', credentials)).rejects.toMatchObject({status: 409});
  expect(mockFetch).toHaveBeenCalledTimes(2);
});
