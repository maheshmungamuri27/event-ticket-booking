import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest, setAuthToken, setUnauthorizedHandler } from './client';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('apiRequest', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    setAuthToken(null);
    setUnauthorizedHandler(null);
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it('sends JSON bodies and parses JSON responses', async () => {
    fetchMock.mockResolvedValue(json(201, { id: '1' }));
    const result = await apiRequest('/api/things', { method: 'POST', body: { a: 1 } });

    expect(result).toEqual({ id: '1' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/things');
    expect(init.body).toBe('{"a":1}');
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json');
  });

  it('attaches the bearer token when one is set', async () => {
    setAuthToken('abc');
    fetchMock.mockResolvedValue(json(200, []));
    await apiRequest('/api/events');
    expect(new Headers(fetchMock.mock.calls[0]![1].headers).get('Authorization')).toBe('Bearer abc');
  });

  it('serialises query params and skips blank ones', async () => {
    fetchMock.mockResolvedValue(json(200, []));
    await apiRequest('/api/events/search', { query: { q: 'jazz', venue: '', minPrice: undefined, category: 'sports' } });
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/events/search?q=jazz&category=sports');
  });

  it('uses the configured API base URL in production', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.com/');
    fetchMock.mockResolvedValue(json(200, []));

    await apiRequest('/api/events/search', { query: { q: 'jazz' } });

    expect(fetchMock.mock.calls[0]![0]).toBe('https://api.example.com/api/events/search?q=jazz');
  });

  it('returns undefined for 204 responses', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    expect(await apiRequest('/api/events/1', { method: 'DELETE' })).toBeUndefined();
  });

  it('throws an ApiError carrying the server code and message', async () => {
    fetchMock.mockResolvedValue(json(409, { error: { code: 'EVENT_CODE_TAKEN', message: 'Code taken' } }));
    await expect(apiRequest('/api/events', { method: 'POST', body: {} })).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      code: 'EVENT_CODE_TAKEN',
      message: 'Code taken',
    });
  });

  it('throws a friendly error when the network is down', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const error = await apiRequest('/api/events').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe('NETWORK_ERROR');
  });

  it('notifies the unauthorized handler on 401 for authenticated requests', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    setAuthToken('stale');
    fetchMock.mockResolvedValue(json(401, { error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } }));

    await expect(apiRequest('/api/events')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('does not treat a failed login (401 without a session) as an expired session', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    fetchMock.mockResolvedValue(json(401, { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } }));

    await expect(apiRequest('/api/auth/login', { method: 'POST', body: {} })).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
