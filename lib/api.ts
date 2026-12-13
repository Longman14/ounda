export async function api<T>(url: string, body?: unknown): Promise<T> {
  const token = document.querySelector<HTMLMetaElement>('meta[name="spacescope-token"]')?.content;
  if (!token || token === '__TOKEN__') {
    throw new Error('The local API token is missing. Open SpaceScope with `node server.js`.');
  }

  const response = await fetch(url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'x-token': token,
      'content-type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`The local server returned an invalid response (${response.status}).`);
  }

  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null && 'error' in payload
      ? String(payload.error)
      : `Request failed (${response.status}).`;
    throw new Error(message);
  }

  return payload as T;
}
