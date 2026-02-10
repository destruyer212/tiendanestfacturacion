import { apiRequest } from '../api/client';
import { AuthUser, setToken, setUser } from './storage';

export type LoginResponse = {
  access_token: string;
  user: AuthUser;
};

export async function login(username: string, password: string, signal?: AbortSignal) {
  const data = await apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
    signal,
  });

  setToken(data.access_token);
  setUser(data.user);
  return data.user;
}
