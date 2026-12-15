const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export const apiDocsUrl = import.meta.env.VITE_API_DOCS_URL || 'http://127.0.0.1:8000/docs';

async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${apiBase}${path}`, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not reach the student API. Check that FastAPI is running.');
  }

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = result?.detail;
    if (typeof detail === 'string') throw new Error(detail);
    if (Array.isArray(detail)) {
      throw new Error(detail.map((item) => `${item.loc.at(-1)}: ${item.msg}`).join('. '));
    }
    throw new Error(response.status >= 500
      ? 'The student API is unavailable. Check that FastAPI and PostgreSQL are running.'
      : `The request failed (${response.status}).`);
  }
  if (result === null) throw new Error('The student API returned an unexpected response.');
  return result;
}

export const studentApi = {
  list(sort, signal) {
    const [sortBy, order] = sort.split(':');
    const params = new URLSearchParams({ sort_by: sortBy, order });
    return request(`/student/sort?${params}`, { signal });
  },
  create(values) {
    return request('/students', { method: 'POST', body: values });
  },
  update(id, values) {
    return request(`/students/${id}`, { method: 'PUT', body: values });
  },
  remove(id) {
    return request(`/students?student_id=${id}`, { method: 'DELETE' });
  },
};
