// Every admin request goes through here. Resolves to the data, or throws an error with a message worth showing.
export async function api(path, method = 'GET', body) {
  const form = body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api/admin/${path}`, {
      method,
      headers: body && !form ? { 'Content-Type': 'application/json' } : undefined,
      body: form ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new Error('No connection to the site. Nothing was saved.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'Something went wrong. Nothing was saved.'), { status: res.status, field: data.field });
  return data;
}
