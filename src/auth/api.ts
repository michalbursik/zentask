export type User = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
};

export type Session = {user: User | null};
export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  constructor(
    public status: number,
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

export async function request<T>(path: string, data?: Record<string, string>): Promise<T> {
  const headers: Record<string, string> = {Accept: 'application/json'};
  if (data) {
    headers['Content-Type'] = 'application/json';
    headers['X-XSRF-TOKEN'] = csrfToken();
  }
  const response = await fetch('/api/' + path, {
    method: data ? 'POST' : 'GET',
    headers,
    body: JSON.stringify(data),
    cache: 'no-store',
  });

  if (response.status === 204) return undefined as T;
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    let message = 'Something went wrong. Please try again.';
    if (response.status === 422 || response.status === 409) message = body.message;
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

export const getSession = () => request<Session>('session');

export async function authenticate(action: 'login' | 'register', data: Record<string, string>) {
  try {
    return await request<{user: User}>(action, data);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 419) throw error;
    const {user} = await getSession();
    if (user) throw new ApiError(409, 'You are already signed in.');
    return request<{user: User}>(action, data);
  }
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Could not reach Zentask. Please try again.';
}
