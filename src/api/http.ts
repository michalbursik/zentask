export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  constructor(
    public status: number | null,
    message: string,
    public errors: FieldErrors = {}
  ) {
    super(message);
  }
}

function csrfToken() {
  const token = document.cookie.split('; ').find((cookie) => cookie.startsWith('XSRF-TOKEN='));
  return decodeURIComponent(token?.slice('XSRF-TOKEN='.length) ?? '');
}

export async function request<T>(
  path: string,
  data?: Record<string, unknown>,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = data ? 'POST' : 'GET'
): Promise<T> {
  const headers: Record<string, string> = {Accept: 'application/json'};
  if (method !== 'GET') {
    headers['Content-Type'] = 'application/json';
    headers['X-XSRF-TOKEN'] = csrfToken();
  }
  const response = await fetch('/api/' + path, {
    method,
    headers,
    body: JSON.stringify(data),
    cache: 'no-store',
  });

  if (response.status === 204) return undefined as T;
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    let message = 'Something went wrong. Please try again.';
    if ([404, 409, 422].includes(response.status) && body.message) message = body.message;
    if (response.status === 419) message = 'Your session has changed. Please try again.';
    if (response.status === 429) {
      const seconds = response.headers.get('Retry-After');
      message = seconds
        ? 'Too many attempts. Try again in ' + seconds + ' seconds.'
        : 'Too many attempts. Please try again later.';
    }
    throw new ApiError(response.status, message, body.errors);
  }
  return response.json();
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Could not reach Zentask. Please try again.';
}
