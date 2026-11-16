const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'

export function getToken() {
  return localStorage.getItem('storyforge_token')
}

export function clearToken() {
  localStorage.removeItem('storyforge_token')
  localStorage.removeItem('storyforge_user')
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  const token = getToken()
  if (token) headers.Authorization = `Token ${token}`
  const response = await fetch(`${API_URL}${path}`, { ...options, headers })
  const data = response.status === 204 ? null : await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.detail || Object.values(data).flat().join(' ') || 'Something went wrong.')
  return data
}

export function register(payload) {
  return request('/auth/register/', { method: 'POST', body: JSON.stringify(payload) })
}

export function login(payload) {
  return request('/auth/login/', { method: 'POST', body: JSON.stringify(payload) })
}

export function logout() {
  return request('/auth/logout/', { method: 'POST' })
}

export function currentUser() {
  return request('/auth/me/')
}

export function nextChapter(storyId, choice) {
  return request(`/stories/${storyId}/chapters/`, {
    method: 'POST',
    body: JSON.stringify({ choice }),
  })
}

export function reviewChapter(storyId, chapterId) {
  return request(`/stories/${storyId}/chapters/${chapterId}/review/`, {
    method: 'POST',
  })
}

export function getStoryMemory(storyId, query = '') {
  return request(`/stories/${storyId}/memory/${query ? `?q=${encodeURIComponent(query)}` : ''}`)
}

export { API_URL }
