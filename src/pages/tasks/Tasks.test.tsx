import {act, fireEvent, screen, waitFor} from '@testing-library/react';
import {deferResponse, mockFetch, respond} from '../../test/http';
import {renderApp, task, user} from '../../test/renderApp';

test('the task index distinguishes loading, a failed read and an empty list', async () => {
  respond(200, {user});
  const finish = deferResponse();
  renderApp('/tasks');
  await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
  expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  expect(screen.queryByText('You are amazing!')).toBeNull();
  await act(async () => finish(500, {}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Please try again.');
  respond(200, {data: []});
  fireEvent.click(screen.getByRole('button', {name: 'Retry'}));
  expect(await screen.findByText('You are amazing!')).toBeVisible();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('a response without data gives a retry action instead of an empty list', async () => {
  respond(200, {user});
  respond(200, {});
  renderApp('/tasks');
  expect(await screen.findByRole('alert')).toHaveTextContent('Please try again.');
  expect(screen.queryByText('Loading…')).toBeNull();
  expect(screen.queryByText('You are amazing!')).toBeNull();
  respond(200, {data: [task]});
  fireEvent.click(screen.getByRole('button', {name: 'Retry'}));
  expect(await screen.findByRole('link', {name: /First task/})).toBeVisible();
});

test('refreshes after a status change and only retries the read on failure', async () => {
  respond(200, {user});
  respond(200, {data: [task]});
  renderApp('/tasks');
  const box = await screen.findByRole('checkbox', {name: 'Toggle First task'});
  respond(200, {data: {...task, done: true}});
  respond(500, {});
  fireEvent.click(box);
  expect(await screen.findByRole('alert')).toHaveTextContent('The change was saved');
  expect(screen.queryByRole('checkbox')).toBeNull();
  expect(mockFetch).toHaveBeenCalledWith(
    '/api/tasks/42/status',
    expect.objectContaining({method: 'PATCH', body: '{"done":true}'})
  );
  respond(200, {data: [{...task, done: true}]});
  fireEvent.click(screen.getByText('Retry'));
  expect(await screen.findByRole('checkbox')).toBeChecked();
  expect(mockFetch.mock.calls.map(([url]) => url)).toEqual([
    '/api/session',
    '/api/tasks',
    '/api/tasks/42/status',
    '/api/tasks',
    '/api/tasks',
  ]);
});

test('waits for a pending status write before reading the destination after navigation', async () => {
  respond(200, {user});
  respond(200, {data: [task]});
  renderApp('/tasks');
  const box = await screen.findByRole('checkbox');
  const finish = deferResponse();
  fireEvent.click(box);
  await waitFor(() => expect(box).toBeDisabled());
  respond(200, {data: {...task, done: true}});
  window.history.pushState(null, '', '/tasks/42');
  fireEvent(window, new Event('popstate'));
  await screen.findByText('Loading…');
  expect(mockFetch).toHaveBeenCalledTimes(3);
  await act(async () => finish(200, {data: {...task, done: true}}));
  expect(await screen.findByText('Mark as incomplete')).toBeVisible();
  expect(mockFetch.mock.calls[3][0]).toBe('/api/tasks/42');
});

test('replaces the missing detail in history and reports it on the list', async () => {
  respond(200, {user});
  respond(404, {message: 'This task is unavailable.'});
  respond(200, {data: []});
  renderApp('/tasks/123');
  const entries = window.history.length;
  expect(await screen.findByText('This task is unavailable.')).toBeVisible();
  expect(window.location.pathname).toBe('/tasks');
  expect(window.history.length).toBe(entries);
});

test('the first click after a failed status write retries it', async () => {
  respond(200, {user});
  respond(200, {data: [task]});
  renderApp('/tasks');
  const box = await screen.findByRole('checkbox');
  respond(500, {});
  fireEvent.click(box);
  await screen.findByRole('alert');
  expect(box).not.toBeChecked();
  respond(200, {data: {...task, done: true}});
  respond(200, {data: [{...task, done: true}]});
  fireEvent.click(box);
  expect(await screen.findByText('Completed')).toBeVisible();
  expect(mockFetch.mock.calls.filter(([, options]) => options.method === 'PATCH')).toHaveLength(2);
});

test('overlapping refreshes keep both tasks disabled until the latest list arrives', async () => {
  const second = {...task, id: 43, title: 'Second task', key: 'ZEN00002'};
  respond(200, {user});
  respond(200, {data: [task, second]});
  renderApp('/tasks');
  const [firstBox, secondBox] = await screen.findAllByRole('checkbox');
  function toggle(box: HTMLElement) {
    respond(200, {data: {...task, done: true}});
    const finish = deferResponse();
    fireEvent.click(box);
    return finish;
  }
  const firstRead = toggle(firstBox);
  await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(4));
  const secondRead = toggle(secondBox);
  await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(6));
  await act(async () => firstRead(200, {data: [task, second]}));
  expect(firstBox).toBeDisabled();
  expect(secondBox).toBeDisabled();
  await act(async () => secondRead(200, {data: [task, second]}));
  expect(firstBox).toBeEnabled();
  expect(secondBox).toBeEnabled();
});

test('after creating a task, a failed index read reports the save and retries only the read', async () => {
  respond(200, {user});
  renderApp('/tasks/new');
  fireEvent.change(await screen.findByLabelText(/Task name/), {target: {value: task.title}});
  respond(201, {data: task});
  respond(500, {message: 'Internal exception'});
  fireEvent.click(screen.getByRole('button', {name: 'Create task'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('The change was saved');
  respond(200, {data: [task]});
  fireEvent.click(screen.getByRole('button', {name: 'Retry'}));
  expect(await screen.findByText(task.title)).toBeVisible();
  expect(mockFetch.mock.calls.map(([, options]) => options.method)).toEqual([
    'GET',
    'POST',
    'GET',
    'GET',
  ]);
});

test('links lead from the task index to creation and detail, then from detail to editing', async () => {
  respond(200, {user});
  respond(200, {data: [task]});
  renderApp('/tasks');
  expect(await screen.findByRole('link', {name: /Add task/})).toHaveAttribute('href', '/tasks/new');
  expect(screen.getByRole('heading', {name: 'Hello Eva!'})).toBeVisible();
  expect(screen.getByRole('heading', {name: 'To-do'})).toBeVisible();
  const link = screen.getByRole('link', {name: /First task/});
  expect(link).toHaveAttribute('href', '/tasks/42');
  respond(200, {data: task});
  fireEvent.click(link);
  const edit = await screen.findByRole('button', {name: 'Edit'});
  expect(screen.getByRole('heading', {name: task.title})).toBeVisible();
  expect(screen.getByText(task.key)).toBeVisible();
  respond(200, {data: task});
  fireEvent.click(edit);
  expect(await screen.findByLabelText(/Task name/)).toHaveValue(task.title);
  expect(screen.getByRole('heading', {name: task.title})).toBeVisible();
  expect(screen.getByText(task.key)).toBeVisible();
  expect(window.location.pathname).toBe('/tasks/42/edit');
  expect(screen.getByRole('link', {name: 'Back'})).toHaveAttribute('href', '/tasks');
});

test('the new task page allows cancelling an unchanged form without saving', async () => {
  respond(200, {user});
  renderApp('/tasks/new');
  expect(await screen.findByRole('heading', {name: 'New task'})).toBeVisible();
  expect(screen.getByRole('link', {name: 'Back'})).toHaveAttribute('href', '/tasks');
  respond(200, {data: []});
  fireEvent.click(screen.getByRole('button', {name: 'Cancel'}));
  expect(await screen.findByText('You are amazing!')).toBeVisible();
  expect(mockFetch.mock.calls.map(([url]) => url)).toEqual(['/api/session', '/api/tasks']);
});

test('submits the untouched draft, shows server errors by field and keeps it editable', async () => {
  respond(200, {user});
  renderApp('/tasks/new');
  const title = await screen.findByLabelText(/Task name/);
  const description = screen.getByLabelText(/Description/);
  const draft = {title: ' Task ', description: 'First\nSecond '};
  fireEvent.change(title, {target: {value: draft.title}});
  fireEvent.change(description, {target: {value: draft.description}});
  respond(422, {
    message: 'Please correct the form.',
    errors: {title: ['Check the name.'], description: ['Check the description.']},
  });
  const create = screen.getByRole('button', {name: 'Create task'});
  fireEvent.click(create);
  await screen.findByText('Check the name.');
  expect(JSON.parse(mockFetch.mock.calls[1][1].body)).toEqual(draft);
  expect(title).toHaveValue(draft.title);
  expect(description).toHaveValue(draft.description);
  await waitFor(() => expect(title).toHaveAccessibleDescription('Check the name.'));
  await waitFor(() => expect(description).toHaveAccessibleDescription('Check the description.'));
  expect(create).toBeDisabled();
  fireEvent.change(title, {target: {value: 'Task'}});
  await waitFor(() => expect(title).not.toHaveAccessibleDescription('Check the name.'));
  expect(create).toBeDisabled();
  fireEvent.change(description, {target: {value: 'First\nSecond'}});
  await waitFor(() =>
    expect(description).not.toHaveAccessibleDescription('Check the description.')
  );
  expect(create).toBeEnabled();
});

test.each(['/tasks/B75', '/tasks/0', '/tasks/invalid/edit', '/tasks/01'])(
  'redirects malformed detail URLs to the index without requesting a task (%s)',
  async (path) => {
    respond(200, {user});
    respond(200, {data: []});
    renderApp(path);
    expect(await screen.findByText('You are amazing!')).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Task not found.');
    expect(window.location.pathname).toBe('/tasks');
    expect(mockFetch.mock.calls.map(([url]) => url)).toEqual(['/api/session', '/api/tasks']);
  }
);

test('switching directly between edit URLs replaces the draft and saves only the current task', async () => {
  respond(200, {user});
  respond(200, {data: task});
  renderApp('/tasks/42/edit');
  fireEvent.change(await screen.findByLabelText(/Task name/), {target: {value: 'Draft'}});
  const second = {...task, id: 43, title: 'Second task', key: 'ZEN00002'};
  respond(200, {data: second});
  window.history.pushState(null, '', '/tasks/43/edit');
  fireEvent(window, new Event('popstate'));
  const input = await screen.findByDisplayValue(second.title);
  expect(screen.getByRole('button', {name: 'Save changes'})).toBeDisabled();
  fireEvent.change(input, {target: {value: 'Edited'}});
  const edited = {...second, title: 'Edited'};
  respond(200, {data: edited});
  respond(200, {data: [edited]});
  fireEvent.click(screen.getByRole('button', {name: 'Save changes'}));
  expect(await screen.findByRole('link', {name: /Edited/})).toBeVisible();
  expect(mockFetch).toHaveBeenCalledWith(
    '/api/tasks/43',
    expect.objectContaining({
      method: 'PATCH',
      body: JSON.stringify({title: 'Edited', description: null}),
    })
  );
});

test('deleting a detail returns to the index and reads the remaining tasks', async () => {
  respond(200, {user});
  respond(200, {data: task});
  renderApp('/tasks/42');
  const remove = await screen.findByRole('button', {name: 'Delete'});
  respond(204, null);
  respond(200, {data: []});
  fireEvent.click(remove);
  expect(await screen.findByText('You are amazing!')).toBeVisible();
  expect(mockFetch.mock.calls.slice(2).map(([url, options]) => [url, options.method])).toEqual([
    ['/api/tasks/42', 'DELETE'],
    ['/api/tasks', 'GET'],
  ]);
});

test('leaving a submitting form waits for the save and does not redirect the next page', async () => {
  respond(200, {user});
  renderApp('/tasks/new');
  fireEvent.change(await screen.findByLabelText(/Task name/), {target: {value: 'New task'}});
  const finish = deferResponse();
  fireEvent.click(screen.getByRole('button', {name: 'Create task'}));
  expect(mockFetch).toHaveBeenLastCalledWith(
    '/api/tasks',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({title: 'New task', description: null}),
    })
  );
  respond(200, {data: task});
  window.history.pushState(null, '', '/tasks/42');
  fireEvent(window, new Event('popstate'));
  await screen.findByText('Loading…');
  expect(mockFetch).toHaveBeenCalledTimes(2);
  await act(async () => finish(201, {data: {...task, id: 43}}));
  expect(await screen.findByRole('button', {name: 'Edit'})).toBeVisible();
  expect(window.location.pathname).toBe('/tasks/42');
  expect(mockFetch).toHaveBeenCalledTimes(3);
});

test('a task removed during editing returns to the list with the server message', async () => {
  respond(200, {user});
  respond(200, {data: task});
  renderApp('/tasks/42/edit');
  fireEvent.change(await screen.findByLabelText(/Task name/), {target: {value: 'Updated'}});
  respond(404, {message: 'This task was removed.'});
  respond(200, {data: []});
  fireEvent.click(screen.getByRole('button', {name: 'Save changes'}));
  expect(await screen.findByText('This task was removed.')).toBeVisible();
  expect(await screen.findByText('You are amazing!')).toBeVisible();
  expect(window.location.pathname).toBe('/tasks');
});

test('opening creation while a previous status request fails reports the failure and keeps the draft', async () => {
  respond(200, {user});
  respond(200, {data: [task]});
  renderApp('/tasks');
  const box = await screen.findByRole('checkbox');
  const finish = deferResponse();
  fireEvent.click(box);
  await waitFor(() => expect(box).toBeDisabled());
  expect(mockFetch).toHaveBeenLastCalledWith(
    '/api/tasks/42/status',
    expect.objectContaining({method: 'PATCH'})
  );
  fireEvent.click(screen.getByRole('link', {name: /Add task/}));
  const title = await screen.findByLabelText(/Task name/);
  fireEvent.change(title, {target: {value: 'Keep me'}});
  await act(async () => finish(500, {}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Please try again.');
  expect(title).toHaveValue('Keep me');
});

test('an unknown page redirects with a one-time message', async () => {
  respond(200, {user});
  respond(200, {data: []});
  renderApp('/tasks/42/unknown');
  await screen.findByText('You are amazing!');
  expect(window.location.pathname).toBe('/tasks');
  expect(screen.getByRole('alert')).toHaveTextContent('Page not found.');
  expect(window.history.state.usr).toBeNull();
});

test.each(['/', '/login', '/register'])('normal entry at %s has no error', async (path) => {
  respond(200, {user});
  respond(200, {data: []});
  renderApp(path);
  await screen.findByText('You are amazing!');
  expect(window.location.pathname).toBe('/tasks');
  expect(screen.queryByRole('alert')).toBeNull();
});
