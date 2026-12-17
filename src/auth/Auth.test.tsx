import {act, fireEvent, screen, waitFor} from '@testing-library/react';
import {deferResponse, mockFetch, respond} from '../test/http';
import {renderApp, task, user} from '../test/renderApp';
import {initials} from '../components/Header';
import {authenticate} from './api';

const credentials = {email: 'martin@srpon.test', password: 'keyboard'};

async function fillRegistration() {
  for (const [label, value] of [
    [/First name$/, user.first_name],
    [/Last name$/, user.last_name],
    [/Email$/, user.email],
    [/Password$/, 'example password'],
  ] as const) {
    const input = await screen.findByLabelText(label);
    await act(async () => {
      fireEvent.change(input, {target: {value}});
    });
  }
}

async function form(register = false) {
  respond(200, {user: null});
  renderApp(register ? '/register' : '/login');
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

test('session initialization announces loading before the login form becomes available', async () => {
  respond(200, {user: null});
  renderApp('/login');
  expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  await screen.findByLabelText(/Email$/);
  expect(screen.queryByRole('status')).toBeNull();
});

test.each([401, 419])('a protected request expiring with %i returns to login', async (status) => {
  respond(200, {user});
  respond(status, {});
  renderApp('/tasks');
  expect(await screen.findByLabelText(/Email$/)).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent('Your session has expired');
});

test.each([200, 401, 419])(
  'ignores a previous account’s late %i after logout and login',
  async (status) => {
    respond(200, {user});
    const finish = deferResponse();
    renderApp('/tasks/42');
    fireEvent.click(await screen.findByText('Eva Nová'));
    respond(204, null);
    fireEvent.click(screen.getByRole('button', {name: 'Log out'}));
    const email = await screen.findByLabelText(/Email$/);
    fireEvent.change(email, {target: {value: 'other@example.test'}});
    fireEvent.change(screen.getByLabelText(/Password$/), {target: {value: 'password'}});
    respond(200, {user: {...user, id: 2, first_name: 'Dan'}});
    respond(200, {data: [{...task, id: 43, title: 'Other task'}]});
    fireEvent.click(screen.getByRole('button', {name: /Log in/}));
    await screen.findByText('Other task');
    await act(async () => finish(status, {data: task}));
    expect(screen.queryByText(task.title)).toBeNull();
    expect(screen.getByText('Other task')).toBeVisible();
    expect(window.location.pathname).toBe('/tasks');
  }
);

test('retries initialization, restores the session and redirects after logout', async () => {
  mockFetch.mockRejectedValueOnce(new Error('offline'));
  renderApp('/login');
  const retry = await screen.findByRole('button', {name: 'Retry'});
  expect(screen.queryByLabelText(/Email$/)).toBeNull();
  respond(200, {user});
  respond(200, {data: []});
  fireEvent.click(retry);
  await screen.findByText('You are amazing!');
  await waitFor(() => expect(window.location.pathname).toBe('/tasks'));
  respond(204, null);
  fireEvent.click(screen.getByText('Eva Nová'));
  fireEvent.click(screen.getByRole('button', {name: 'Log out'}));
  await screen.findByLabelText(/Email$/);
  await waitFor(() => expect(window.location.pathname).toBe('/login'));
  expect(mockFetch).toHaveBeenLastCalledWith(
    '/api/logout',
    expect.objectContaining({method: 'POST'})
  );
});

test.each([true, false])(
  'checks the session after losing the logout response (still signed in=%s)',
  async (signedIn) => {
    respond(200, {user});
    respond(200, {data: []});
    renderApp('/tasks');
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
  renderApp('/register');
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
  respond(200, {data: []});
  fireEvent.click(screen.getByRole('button', {name: 'Register'}));
  await screen.findByText('Hello Eva!');
  expect(screen.getByText(/signed in automatically/)).toBeVisible();
  await waitFor(() => expect(window.location.pathname).toBe('/tasks'));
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
  renderApp('/register');
  await fillRegistration();
  mockFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
  fireEvent.click(screen.getByRole('button', {name: 'Register'}));
  await screen.findByRole('alert');
  respond(409, {message: 'You are already signed in.'});
  respond(200, {user});
  respond(200, {data: []});
  fireEvent.click(screen.getByRole('button', {name: 'Register'}));
  await screen.findByText('You are amazing!');
  expect(screen.getByRole('status')).toHaveTextContent('You were already signed in.');
});

test('keeps the current form during login even when the URL changes', async () => {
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
  window.history.replaceState(null, '', '/register');
  fireEvent(window, new Event('popstate'));
  await waitFor(() => expect(window.location.pathname).toBe('/login'));
  expect(screen.queryByLabelText(/First name$/)).toBeNull();
  await act(async () => rejectLogin(new Error('offline')));
  expect(screen.getByRole('link', {name: 'Register'})).toBeVisible();
  expect(screen.getByLabelText(/Email$/)).toHaveValue(user.email);

  // The server may have signed the user in before the response was lost.
  respond(409, {message: 'You are already signed in.'});
  respond(200, {user});
  respond(200, {data: []});
  fireEvent.click(screen.getByRole('button', {name: 'Log in'}));
  expect(await screen.findByText('You were already signed in.')).toBeVisible();
  await waitFor(() => expect(window.location.pathname).toBe('/tasks'));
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

test('keeps unsaved task content through a failed session refresh for the same account', async () => {
  respond(200, {user});
  renderApp('/tasks/new');
  fireEvent.change(await screen.findByLabelText(/Task name/), {target: {value: 'My draft'}});
  mockFetch.mockRejectedValueOnce(new Error('offline'));
  fireEvent(document, new Event('visibilitychange'));
  const retry = await screen.findByRole('button', {name: 'Retry'});
  expect(screen.queryByRole('textbox')).toBeNull();
  respond(200, {user});
  fireEvent.click(retry);
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  expect(await screen.findByLabelText(/Task name/)).toHaveValue('My draft');
});

test('session expiry still applies after leaving the page that sent the request', async () => {
  respond(200, {user});
  const finish = deferResponse();
  renderApp('/tasks');
  await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
  window.history.pushState(null, '', '/tasks/new');
  fireEvent(window, new Event('popstate'));
  await screen.findByLabelText(/Task name/);
  await act(async () => finish(401, {}));
  expect(await screen.findByLabelText(/Email$/)).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent('Your session has expired');
});

test('registration validates all fields on submit and allows retrying the same data', async () => {
  await form(true);
  const submit = screen.getByRole('button', {name: 'Register'});
  await act(async () => {
    fireEvent.click(submit);
  });
  expect(screen.getAllByText('The field is mandatory')).toHaveLength(4);
  expect(mockFetch).toHaveBeenCalledTimes(1);
  await fillRegistration();
  respond(422, {errors: {email: ['Email already taken.']}});
  fireEvent.click(submit);
  await screen.findByText('Email already taken.');
  respond(201, {user});
  respond(200, {data: []});
  fireEvent.click(submit);
  await screen.findByText('Hello Eva!');
  expect(mockFetch.mock.calls[2][1].body).toBe(mockFetch.mock.calls[1][1].body);
});

test.each([
  ['/tasks/42/edit', 'Please log in to view your tasks.'],
  ['/unknown', 'Page not found.'],
])('explains why a guest was redirected from %s', async (path, message) => {
  respond(200, {user: null});
  renderApp(path);
  await screen.findByLabelText(/Email$/);
  expect(window.location.pathname).toBe('/login');
  expect(await screen.findByRole('status')).toHaveTextContent(message);
  fireEvent.click(screen.getByRole('button', {name: 'Dismiss'}));
  expect(screen.queryByRole('status')).toBeNull();
});

test('a logout rejected with 419 rechecks the session before keeping private tasks visible', async () => {
  respond(200, {user});
  respond(200, {data: [task]});
  renderApp('/tasks');
  await screen.findByText(task.title);
  respond(419, {});
  respond(200, {user: null});
  fireEvent.click(screen.getByText('Eva Nová'));
  fireEvent.click(screen.getByRole('button', {name: 'Log out'}));
  await screen.findByLabelText(/Email$/);
  expect(screen.queryByText(task.title)).toBeNull();
  expect(screen.getByRole('status')).toHaveTextContent('logged out');
});
