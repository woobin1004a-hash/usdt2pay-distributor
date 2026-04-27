const TOKEN_KEY = 'partner_wallet_token';
export const SESSION_UPDATED_EVENT = 'session.updated';
export const SETTLEMENT_UPDATED_EVENT = 'settlement.updated';

export type AuthUser = {
  sub: string;
  username: string;
  role: 'admin' | 'site';
  siteCode?: string;
};

export type SessionUpdatedEvent = {
  type: typeof SESSION_UPDATED_EVENT;
  siteCode: string;
  sessionId: string;
  status: string;
  transactionHash?: string;
};

export type SettlementUpdatedEvent = {
  type: typeof SETTLEMENT_UPDATED_EVENT;
  siteCode: string;
  settlementId: string;
  walletAssignmentId: string;
  orderRef: string;
  status: 'detected' | 'forwarding' | 'forwarded' | 'failed' | 'manual_required';
  sweepTxHash?: string;
  gasTopUpTxHash?: string;
  failureReason?: string;
  forwardedAt?: string;
  lastAttemptedAt?: string;
};

export type DashboardEvent = SessionUpdatedEvent | SettlementUpdatedEvent;

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function getTokenUser(): AuthUser | null {
  const token = getToken();
  if (!token) return null;
  const payload = token.split('.')[1];
  if (!payload) return null;
  try {
    const normalized = payload
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(payload.length / 4) * 4, '=');
    return JSON.parse(atob(normalized)) as AuthUser;
  } catch {
    return null;
  }
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function authenticatedFetch(path: string, init: RequestInit = {}) {
  const token = getToken();
  return fetch(path, {
    ...init,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await authenticatedFetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || data.error || 'Request failed');
  }
  return data as T;
}

export async function streamSessionEvents(input: {
  signal: AbortSignal;
  onEvent: (event: DashboardEvent) => void;
}) {
  const response = await authenticatedFetch('/api/sessions/events', {
    signal: input.signal,
  });
  if (response.status === 401) throw new Error('Unauthorized');
  if (!response.ok || !response.body) {
    throw new Error('Session event stream failed');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (!input.signal.aborted) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    buffer = buffer.replace(/\r\n/g, '\n');
    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';
    parts.forEach((part) => {
      const event = parseSessionEvent(part);
      if (event) input.onEvent(event);
    });
  }
}

function parseSessionEvent(chunk: string): DashboardEvent | null {
  let eventName = '';
  const dataLines: string[] = [];
  chunk.replace(/\r\n/g, '\n').split('\n').forEach((line) => {
    if (line.startsWith('event:')) eventName = line.slice(6).trim();
    if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
  });
  if (
    ![SESSION_UPDATED_EVENT, SETTLEMENT_UPDATED_EVENT].includes(eventName) ||
    dataLines.length === 0
  ) {
    return null;
  }
  try {
    const event = JSON.parse(dataLines.join('\n')) as Partial<DashboardEvent>;
    if (event.type === SESSION_UPDATED_EVENT) {
      if (!event.siteCode || !event.sessionId) return null;
      return event as SessionUpdatedEvent;
    }
    if (event.type === SETTLEMENT_UPDATED_EVENT) {
      if (!event.siteCode || !event.settlementId || !event.walletAssignmentId) {
        return null;
      }
      return event as SettlementUpdatedEvent;
    }
    return null;
  } catch {
    return null;
  }
}
