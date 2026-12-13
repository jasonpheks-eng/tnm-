// Security utilities: salted SHA-256 PIN hashing, +265 phone validation, idempotency, rate-limiting

export async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic FNV-1a 64-bit style digest if subtle is unavailable in insecure origin
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) {
    hash ^= data[i];
    hash = Math.imul(hash, 16777619);
  }
  return `fb_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function generateSalt(): string {
  const arr = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function normalizeMalawiPhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+265') && digits.length === 13) return digits;
  if (digits.startsWith('265') && digits.length === 12) return `+${digits}`;
  if (digits.startsWith('0') && digits.length === 10) return `+265${digits.slice(1)}`;
  if (/^[89]\d{8}$/.test(digits)) return `+265${digits}`;
  return raw.trim();
}

export function isValidMalawiPhone(raw: string): boolean {
  const normalized = normalizeMalawiPhone(raw);
  return /^\+265(88|89|98|99|31)\d{7}$/.test(normalized);
}

export function formatMalawiPhoneDisplay(raw: string): string {
  const norm = normalizeMalawiPhone(raw);
  if (/^\+265\d{9}$/.test(norm)) {
    return `+265 ${norm.slice(4, 7)} ${norm.slice(7, 10)} ${norm.slice(10, 13)}`;
  }
  return raw;
}

export function formatLocalPhoneCompact(raw: string): string {
  const norm = normalizeMalawiPhone(raw);
  if (/^\+265\d{9}$/.test(norm)) {
    return `0${norm.slice(4)}`;
  }
  return raw;
}

const rateBucket = new Map<string, number[]>();

export function checkClientRateLimit(actionKey: string, maxRequests = 8, windowMs = 60_000): boolean {
  const now = Date.now();
  const recent = (rateBucket.get(actionKey) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxRequests) {
    rateBucket.set(actionKey, recent);
    return false;
  }
  recent.push(now);
  rateBucket.set(actionKey, recent);
  return true;
}
