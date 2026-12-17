import {deferResponse, mockFetch, respond} from '../test/http';
import {createClient} from './client';

test('a direct read waits for earlier writes on its own client only', async () => {
  const first = createClient(jest.fn());
  const second = createClient(jest.fn());
  const finish = deferResponse();
  respond(200, {data: []});
  respond(200, {data: []});

  const write = first.patch('tasks/1', {title: 'Updated'});
  const read = first.list('tasks');
  await second.list('tasks');
  expect(mockFetch).toHaveBeenCalledTimes(2);
  finish(200, {data: {id: 1}});
  await Promise.all([write, read]);
  expect(mockFetch).toHaveBeenCalledTimes(3);
});

test('a queued read does not run with the next account’s cookies', async () => {
  let active = true;
  const client = createClient(jest.fn(), () => active);
  respond(204, null);
  const write = client.delete('tasks/1');
  const read = client.list('tasks');
  active = false;
  await write;
  await expect(read).rejects.toMatchObject({name: 'AbortError'});
  expect(mockFetch).toHaveBeenCalledTimes(1);
});

test.each([{}, {data: null}, {data: []}, {data: 'text'}])(
  'rejects malformed single-resource responses (%j)',
  async (body) => {
    respond(200, body);
    await expect(createClient(jest.fn()).get('tasks/1')).rejects.toThrow('Please try again.');
  }
);

test.each([{data: {}}, {data: [null]}])('rejects malformed lists (%j)', async (body) => {
  respond(200, body);
  await expect(createClient(jest.fn()).list('tasks')).rejects.toThrow('Please try again.');
});
