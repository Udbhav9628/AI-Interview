export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = 8000
) {
  const ac = new AbortController();
  const id = setTimeout(() => ac.abort(), timeoutMs);
  const merged: RequestInit = { ...init, signal: ac.signal };
  try {
    const res = await fetch(input, merged);
    return res;
  } finally {
    clearTimeout(id);
  }
}

export async function runWithSingleRetry<T>(
  fn: () => Promise<T>,
  backoffMs = 1200
): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    await new Promise((r) => setTimeout(r, backoffMs));
    return fn();
  }
}
