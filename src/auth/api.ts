import {ApiError, request} from '../api/http';

export type User = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
};

export type Session = {user: User | null};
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

export const logout = () => request<void>('logout', {});
