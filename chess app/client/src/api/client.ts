import type { AuthResponse, CreateGamePayload, GameRecord } from '../types/chess';

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') || 'http://localhost:4000/api';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError('Unable to reach server. Make sure the backend is running.', 0);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      typeof data === 'object' && data !== null && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export const authApi = {
  register(payload: { username: string; email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const gamesApi = {
  list(token: string): Promise<{ games: GameRecord[] }> {
    return request<{ games: GameRecord[] }>('/games', { method: 'GET' }, token);
  },

  getById(token: string, id: number): Promise<{ game: GameRecord }> {
    return request<{ game: GameRecord }>(`/games/${id}`, { method: 'GET' }, token);
  },

  create(token: string, payload: CreateGamePayload): Promise<{ game: GameRecord }> {
    return request<{ game: GameRecord }>(
      '/games',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    );
  },

  remove(token: string, id: number): Promise<{ message: string; id: number }> {
    return request<{ message: string; id: number }>(
      `/games/${id}`,
      { method: 'DELETE' },
      token,
    );
  },
};
