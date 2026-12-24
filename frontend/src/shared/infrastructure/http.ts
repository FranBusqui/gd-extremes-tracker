export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, url: string) {
    super(`${status} en ${url}`);
    this.status = status;
  }
}

export async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) throw new HttpError(res.status, url);
  return res.json();
}

/** Envía JSON a nuestro servidor y devuelve la respuesta. */
export async function send(method: string, url: string, body?: unknown) {
  const res = await fetch(url, body === undefined
    ? { method }
    : { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new HttpError(res.status, url);
  return res;
}

/** Un 404 vuelve como null; el resto de los errores se lanza. */
export async function orNull<T>(request: Promise<T>) {
  try {
    return await request;
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) return null;
    throw err;
  }
}
