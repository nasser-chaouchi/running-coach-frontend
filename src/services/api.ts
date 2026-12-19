import { config } from '../config';
import type {
  Activity,
  Adaptation,
  CorosStatus,
  GeneratePlanBody,
  ImportResult,
  LoadPoint,
  NewActivity,
  Plan,
  PlanDetail,
  PlannedSession,
  Profile,
  Recommendation,
  SessionStatus,
  WeeklyAnalytics,
} from '../types';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// --- Authentification ----------------------------------------------------------------------
type TokenProvider = () => Promise<string | null>;
let tokenProvider: TokenProvider = async () => null;
export const setTokenProvider = (fn: TokenProvider) => {
  tokenProvider = fn;
};

// --- État « le serveur se réveille » (cold start Render Free) -----------------------------------
let waking = false;
const listeners = new Set<(waking: boolean) => void>();
function setWaking(value: boolean) {
  if (waking === value) return;
  waking = value;
  listeners.forEach((l) => l(value));
}
export function subscribeWaking(listener: (waking: boolean) => void): () => void {
  listeners.add(listener);
  listener(waking);
  return () => {
    listeners.delete(listener);
  };
}

// --- Requêtes ------------------------------------------------------------------------------
const RETRYABLE_STATUS = new Set([502, 503, 504]);

export interface RequestOptions {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Nombre de nouvelles tentatives. Par défaut : 4 pour GET, 0 sinon (évite les doublons). */
  retries?: number;
  /** Délai de base entre deux tentatives (augmente à chaque essai). */
  backoffMs?: number;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function fetchOnce(path: string, opts: RequestOptions, token: string | null) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 20_000);
  const forwardAbort = () => controller.abort();
  opts.signal?.addEventListener('abort', forwardAbort, { once: true });
  try {
    return await fetch(`${config.apiUrl}${path}`, {
      method: opts.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', forwardAbort);
  }
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = (data as { error?: { code?: string; message?: string; details?: unknown } } | null)
      ?.error;
    throw new ApiError(
      res.status,
      err?.code ?? 'http_error',
      err?.message ?? `Erreur serveur (${res.status}).`,
      err?.details,
    );
  }
  return data as T;
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const method = opts.method ?? 'GET';
  const attempts = 1 + (opts.retries ?? (method === 'GET' ? 4 : 0));
  const backoff = opts.backoffMs ?? 2_000;
  const token = await tokenProvider();

  for (let i = 0; i < attempts; i++) {
    const lastAttempt = i === attempts - 1;
    try {
      const res = await fetchOnce(path, opts, token);
      if (RETRYABLE_STATUS.has(res.status) && !lastAttempt) {
        setWaking(true);
        await sleep(backoff * (i + 1), opts.signal);
        continue;
      }
      setWaking(false);
      return await parse<T>(res);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (opts.signal?.aborted) throw error; // annulée par l'appelant : pas de nouvel essai
      if (!lastAttempt) {
        setWaking(true); // délai dépassé ou réseau coupé : le serveur démarre probablement
        await sleep(backoff * (i + 1), opts.signal);
        continue;
      }
    }
  }
  setWaking(false);
  throw new ApiError(0, 'network_error', 'Le serveur ne répond pas. Réessayez dans un instant.');
}

/** À appeler au chargement : réveille le backend avant la première action de l'utilisateur. */
export function wakeServer(): Promise<void> {
  return request<unknown>('/health', { timeoutMs: 15_000, retries: 6 }).then(
    () => undefined,
    () => undefined,
  );
}

// --- Endpoints -----------------------------------------------------------------------------
const json = (method: string, body?: unknown) => ({ method, body });

export const api = {
  getProfile: (signal?: AbortSignal) => request<Profile>('/me/profile', { signal }),
  saveProfile: (p: Profile) => request<Profile>('/me/profile', json('PUT', p)),
  exportData: () => request<unknown>('/me/export'),
  deleteData: (deleteAccount: boolean) =>
    request<void>(`/me?delete_account=${deleteAccount}`, json('DELETE')),

  listActivities: (signal?: AbortSignal) =>
    request<Activity[]>('/activities?limit=100', { signal }),
  createActivity: (a: NewActivity) => request<Activity>('/activities', json('POST', a)),
  deleteActivity: (id: string) => request<void>(`/activities/${id}`, json('DELETE')),

  weekly: (signal?: AbortSignal) => request<WeeklyAnalytics>('/analytics/weekly?weeks=26', { signal }),
  load: (signal?: AbortSignal) => request<LoadPoint[]>('/analytics/load?days=120', { signal }),

  recommendations: (signal?: AbortSignal) => request<Recommendation[]>('/recommendations', { signal }),
  refreshRecommendations: () =>
    request<Recommendation[]>('/recommendations/refresh', json('POST')),
  ackRecommendation: (id: string) => request<void>(`/recommendations/${id}/ack`, json('POST')),

  plans: (signal?: AbortSignal) => request<Plan[]>('/plans', { signal }),
  plan: (id: string, signal?: AbortSignal) => request<PlanDetail>(`/plans/${id}`, { signal }),
  generatePlan: (body: GeneratePlanBody) =>
    request<PlanDetail>('/plans/generate', { ...json('POST', body), timeoutMs: 40_000 }),
  patchSession: (id: string, status: SessionStatus) =>
    request<PlannedSession>(`/sessions/${id}`, json('PATCH', { status })),
  corosStatus: (signal?: AbortSignal) => request<CorosStatus>('/coros/status', { signal }),
  corosConnect: () =>
    request<{ authorization_url: string }>('/coros/connect', { ...json('POST'), timeoutMs: 40_000 }),
  corosSync: () => request<ImportResult>('/coros/sync', { ...json('POST'), timeoutMs: 90_000 }),
  corosDisconnect: () => request<void>('/coros/connection', json('DELETE')),

  adaptPlan: (id: string) => request<Adaptation | null>(`/plans/${id}/adapt`, json('POST')),
};
