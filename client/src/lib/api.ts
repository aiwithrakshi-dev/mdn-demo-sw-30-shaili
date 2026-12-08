/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string[]>;
  issues?: any[];

  constructor(status: number, code: string, message: string, fields?: Record<string, string[]>, issues?: any[]) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.issues = issues;
  }
}

export async function apiFetch<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers || {});
  headers.set('X-Requested-With', 'Shaili');
  if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: { code: 'INVALID_JSON', message: text || 'Unexpected response' } };
  }

  if (!res.ok) {
    const err = data?.error || {};
    throw new ApiError(
      res.status,
      err.code || 'REQUEST_FAILED',
      err.message || `Request failed (${res.status})`,
      err.fields,
      err.issues
    );
  }
  return data as T;
}
