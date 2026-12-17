import {ApiError, errorMessage, request} from './http';

type WriteMethod = 'POST' | 'PATCH' | 'DELETE';

function isRecord(value: unknown) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function createClient(onExpired: () => void, isActive = () => true) {
  const writes = new Set<Promise<unknown>>();

  async function send<T>(
    method: 'GET' | WriteMethod,
    path: string,
    data?: Record<string, unknown>,
    shape: 'item' | 'list' = 'item'
  ) {
    if (!isActive()) throw new DOMException('Session ended', 'AbortError');
    try {
      const body = await request<{data: T}>(path, data, method);
      if (method === 'DELETE') return undefined as T;
      const value = body?.data;
      const valid =
        shape === 'list' ? Array.isArray(value) && value.every(isRecord) : isRecord(value);
      if (!valid) throw new ApiError(null, 'Unexpected response from Zentask. Please try again.');
      return value;
    } catch (error) {
      if (
        isActive() &&
        error instanceof ApiError &&
        (error.status === 401 || error.status === 419)
      ) {
        onExpired();
      }
      throw error;
    }
  }

  function write<T>(method: WriteMethod, path: string, data?: Record<string, unknown>) {
    const operation = send<T>(method, path, data);
    writes.add(operation);
    return operation.finally(() => writes.delete(operation));
  }

  // Snapshot writes started before navigation. The new page can render while they finish.
  async function waitForWrites() {
    const results = await Promise.allSettled(writes);
    const failed = results.find((result) => result.status === 'rejected');
    return {
      saved: results.some((result) => result.status === 'fulfilled'),
      failure: failed ? errorMessage(failed.reason) : '',
    };
  }

  async function read<T>(path: string, shape: 'item' | 'list') {
    if (writes.size) await waitForWrites();
    return send<T>('GET', path, undefined, shape);
  }

  return {
    waitForWrites,
    get: <T>(path: string) => read<T>(path, 'item'),
    list: <T>(path: string) => read<T[]>(path, 'list'),
    post: <T>(path: string, data: Record<string, unknown>) => write<T>('POST', path, data),
    patch: <T>(path: string, data: Record<string, unknown>) => write<T>('PATCH', path, data),
    delete: (path: string) => write<void>('DELETE', path),
  };
}

export type Client = ReturnType<typeof createClient>;
