import {act, fireEvent, screen} from '@testing-library/react';
import {deferResponse, mockFetch, respond} from '../../test/http';
import {renderApp, task, user} from '../../test/renderApp';

async function openForm(saved?: {description: string | null}) {
  respond(200, {user});
  if (saved) respond(200, {data: {...task, ...saved}});
  renderApp(saved ? '/tasks/42/edit' : '/tasks/new');
  return {
    title: await screen.findByLabelText(/Task name/),
    description: screen.getByLabelText(/Description/),
  };
}

test('Enter inserts a line break and Shift+Enter submits once outside IME composition', async () => {
  const {title, description} = await openForm();
  const finish = deferResponse();
  const shortcut = {key: 'Enter', shiftKey: true};
  fireEvent.change(title, {target: {value: '   '}});
  const create = screen.getByRole('button', {name: 'Create task'});
  expect(create).toBeDisabled();
  fireEvent.keyDown(description, shortcut);
  fireEvent.change(title, {target: {value: task.title}});
  expect(fireEvent.keyDown(description, {key: 'Enter'})).toBe(true);
  expect(fireEvent.keyDown(description, {...shortcut, isComposing: true})).toBe(true);
  fireEvent.keyDown(description, {...shortcut, repeat: true});
  expect(mockFetch).toHaveBeenCalledTimes(1);
  expect(create).toHaveAttribute('aria-keyshortcuts', 'Shift+Enter');
  expect(create).toHaveTextContent('Shift + Enter');

  fireEvent.keyDown(description, shortcut);
  fireEvent.keyDown(description, shortcut);
  fireEvent.keyDown(description, {key: 'Escape'});
  expect(window.location.pathname).toBe('/tasks/new');
  expect(mockFetch).toHaveBeenCalledTimes(2);
  expect(mockFetch).toHaveBeenLastCalledWith(
    '/api/tasks',
    expect.objectContaining({method: 'POST'})
  );
  respond(200, {data: [task]});
  await act(async () => finish(201, {data: task}));
  expect(await screen.findByRole('link', {name: /First task/})).toBeVisible();
});

test('Escape cancels creation without saving', async () => {
  const {title} = await openForm();
  fireEvent.change(title, {target: {value: 'Unsubmitted'}});
  respond(200, {data: []});
  fireEvent.keyDown(title, {key: 'Escape'});
  await screen.findByText('You are amazing!');
  expect(window.location.pathname).toBe('/tasks');
  expect(mockFetch.mock.calls.map(([, options]) => options.method)).toEqual(['GET', 'GET']);
});

test('Escape restores edited fields and a second Escape leaves the unchanged form', async () => {
  const {title, description} = await openForm({description: 'Original'});
  fireEvent.change(title, {target: {value: 'Edited'}});
  fireEvent.change(description, {target: {value: 'Modified'}});
  fireEvent.keyDown(description, {key: 'Escape', isComposing: true});
  expect(description).toHaveValue('Modified');
  fireEvent.keyDown(description, {key: 'Escape'});
  expect(title).toHaveValue(task.title);
  expect(description).toHaveValue('Original');
  expect(screen.getByRole('button', {name: 'Save changes'})).toBeDisabled();
  expect(window.location.pathname).toBe('/tasks/42/edit');
  respond(200, {data: [task]});
  fireEvent.keyDown(description, {key: 'Escape'});
  await screen.findByRole('link', {name: /First task/});
  expect(window.location.pathname).toBe('/tasks');
  expect(mockFetch.mock.calls.map(([, options]) => options.method)).toEqual(['GET', 'GET', 'GET']);
});

test('Discard restores the saved title even when the edited title is invalid', async () => {
  const {title} = await openForm(task);
  const discard = screen.getByRole('button', {name: 'Discard changes'});
  const save = screen.getByRole('button', {name: 'Save changes'});
  expect(discard).toBeDisabled();
  expect(save).toBeDisabled();
  fireEvent.change(title, {target: {value: ` ${task.title} `}});
  expect(save).toBeEnabled();
  fireEvent.change(title, {target: {value: ''}});
  expect(save).toBeDisabled();
  expect(discard).toBeEnabled();
  fireEvent.click(discard);
  expect(title).toHaveValue(task.title);
  expect(discard).toBeDisabled();
  expect(save).toBeDisabled();
});

test.each([
  [null, '  \n  '],
  ['Notes', ''],
  ['One  two\nthree', 'One two\nthree'],
])(
  'the edit buttons reflect exact changes to a saved description of %j',
  async (original, edited) => {
    const {description} = await openForm({description: original});
    const discard = screen.getByRole('button', {name: 'Discard changes'});
    const save = screen.getByRole('button', {name: 'Save changes'});
    fireEvent.change(description, {target: {value: edited}});
    expect(discard).toBeEnabled();
    expect(save).toBeEnabled();
    fireEvent.change(description, {target: {value: original ?? ''}});
    expect(discard).toBeDisabled();
    expect(save).toBeDisabled();
  }
);

test('only enables creation within the title character and description byte limits', async () => {
  const {title, description} = await openForm();
  const create = screen.getByRole('button', {name: 'Create task'});
  fireEvent.change(title, {target: {value: '😀'.repeat(255)}});
  fireEvent.change(description, {target: {value: 'ř'.repeat(32767) + 'a'}});
  expect(create).toBeEnabled();
  fireEvent.change(title, {target: {value: '😀'.repeat(256)}});
  expect(create).toBeDisabled();
  expect(await screen.findByText('Use at most 255 characters.')).toBeVisible();
  fireEvent.change(title, {target: {value: 'Task'}});
  fireEvent.change(description, {target: {value: 'ř'.repeat(32768)}});
  expect(create).toBeDisabled();
  expect(await screen.findByText('Use at most 65535 UTF-8 bytes.')).toBeVisible();
});
