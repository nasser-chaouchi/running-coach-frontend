import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, request, subscribeWaking } from './api';

const ok = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => vi.unstubAllGlobals());

describe('request', () => {
  it('convertit une erreur API en ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(ok({ error: { code: 'not_found', message: 'Introuvable.' } }, 404)),
    );
    await expect(request('/x')).rejects.toMatchObject({ status: 404, code: 'not_found' });
  });

  it('réessaie un GET après un 503 (cold start) puis réussit', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(ok({ status: 'ok' }));
    vi.stubGlobal('fetch', fetchMock);
    const states: boolean[] = [];
    const unsubscribe = subscribeWaking((w) => states.push(w));
    await expect(request('/health', { backoffMs: 1 })).resolves.toEqual({ status: 'ok' });
    unsubscribe();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(states).toContain(true);
    expect(states.at(-1)).toBe(false);
  });

  it('ne réessaie pas un POST (évite les doublons)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status: 503 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(request('/activities', { method: 'POST', body: {} })).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('renvoie network_error si le serveur ne répond jamais', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(request('/health', { retries: 1, backoffMs: 1 })).rejects.toMatchObject({
      code: 'network_error',
    });
  });

  it("n'insiste pas quand l'appelant annule la requête", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn().mockImplementation(() => {
      controller.abort();
      return Promise.reject(new DOMException('aborted', 'AbortError'));
    });
    vi.stubGlobal('fetch', fetchMock);
    await expect(request('/x', { signal: controller.signal, backoffMs: 1 })).rejects.toBeDefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
