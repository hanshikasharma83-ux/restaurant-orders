const BASE = import.meta.env.VITE_API_URL || '';

export function getToken() {
  return localStorage.getItem('token');
}

export function setToken(token) {
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
}

// One place for every request: it adds the login token, and turns an error
// reply into a normal JavaScript error that carries the server's own message.
// A read (GET) is tried up to three times if the connection drops or the server
// answers with a server error, because free hosting wakes up slowly and a
// network can blip. Changes (POST, PATCH, DELETE) are never repeated, so an
// order can never be created twice by a retry.
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const attempts = method === 'GET' ? 3 : 1;
  let res;
  for (let i = 0; i < attempts; i += 1) {
    try {
      res = await fetch(`${BASE}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      if (res.status < 500 || i === attempts - 1) break;
    } catch {
      if (i === attempts - 1) throw new Error('Cannot reach the server. Please try again.');
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // some replies have no body
  }
  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}