import type {Task, TaskContent} from '../tasks';
import type {Client} from './client';

const path = (id: string | number) => `tasks/${id}`;

function payload({title, description}: TaskContent) {
  return {title, description: description === '' ? null : description};
}

export function createTaskApi(client: Client) {
  return {
    list: () => client.list<Task>('tasks'),
    get: (id: string) => client.get<Task>(path(id)),
    create: (content: TaskContent) => client.post<Task>('tasks', payload(content)),
    update: (id: number, content: TaskContent) => client.patch<Task>(path(id), payload(content)),
    setStatus: (id: number, done: boolean) => client.patch<Task>(path(id) + '/status', {done}),
    remove: (id: number) => client.delete(path(id)),
  };
}
