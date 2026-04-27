import { SECURITY } from '../constants/security.constants';

export function stringifyLogValue(value: unknown): string {
  if (value instanceof Error) {
    return value.stack || value.message;
  }

  if (typeof value === 'string') return value;

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function sanitizeLogValue(
  value: unknown,
  seen = new WeakSet<object>(),
): unknown {
  if (Buffer.isBuffer(value)) return `[Buffer ${value.length} bytes]`;
  if (!value || typeof value !== 'object') return value;
  if (seen.has(value)) return '[Circular]';
  seen.add(value);

  const valueWithJson = value as { toJSON?: () => unknown };
  const plain =
    typeof valueWithJson.toJSON === 'function' ? valueWithJson.toJSON() : value;

  if (Array.isArray(plain)) {
    return plain.map((item) => sanitizeLogValue(item, seen));
  }

  if (!plain || typeof plain !== 'object') return plain;

  const sanitized: Record<string, unknown> = {
    ...(plain as Record<string, unknown>),
  };

  for (const [key, fieldValue] of Object.entries(sanitized)) {
    if (SECURITY.SENSITIVE_BODY_FIELDS.includes(key)) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof fieldValue === 'object' && fieldValue !== null) {
      sanitized[key] = sanitizeLogValue(fieldValue, seen);
    }
  }

  return sanitized;
}

export function truncateLogValue(value: unknown): string {
  if (value === undefined || value === null) return 'null';

  const sanitized = sanitizeLogValue(value);

  try {
    const result = JSON.stringify(sanitized);
    if (result.length > SECURITY.LOG_MAX_BODY_LENGTH) {
      return `${result.substring(0, SECURITY.LOG_MAX_BODY_LENGTH)}...[TRUNCATED]`;
    }
    return result;
  } catch {
    return '[Unserializable]';
  }
}
