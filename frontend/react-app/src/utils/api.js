const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'

// Get saved authentication token
export function getToken() {
  return localStorage.getItem('storyforge_token')
}

// Save authentication token and user information
export function saveAuth(data) {
  const token = data.token || data.key

  if (token) {
    localStorage.setItem('storyforge_token', token)
  }

  if (data.user) {
    localStorage.setItem('storyforge_user', JSON.stringify(data.user))
  }

  return data
}

// Remove authentication information
export function clearToken() {
  localStorage.removeItem('storyforge_token')
  localStorage.removeItem('storyforge_user')
}

// Send requests to Django
async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  }

  const token = getToken()

  if (token) {
    headers.Authorization = `Token ${token}`
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers
  })

  const data = response.status === 204
    ? null
    : await response.json().catch(() => ({}))

  if (!response.ok) {
    const message =
      data?.detail ||
      Object.values(data || {}).flat().join(' ') ||
      'Something went wrong.'

    throw new Error(message)
  }

  return data
}

// ===============================
// USER AUTHENTICATION
// ===============================

// Register new user
export function register(payload) {
  return request('/auth/register/', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
}

// Login user
export function login(payload) {
  return request('/auth/login/', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
}

// Logout user
export function logout() {
  return request('/auth/logout/', {
    method: 'POST'
  })
}

// Get current logged-in user
export function currentUser() {
  return request('/auth/me/')
}

// ===============================
// STORY MANAGEMENT
// ===============================

// Create a new story in Django
export function createStory(payload) {
  return request('/stories/', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
}

// Retrieve all stories for the logged-in user
export function getStories() {
  return request('/stories/')
}

// Retrieve a specific story
// Requires a matching Django detail endpoint.
export function getStory(storyId) {
  return request(`/stories/${storyId}/`)
}

export function deleteStory(storyId) {
  return request(`/stories/${storyId}/`, { method: 'DELETE' })
}

// ===============================
// CHAPTER GENERATION
// ===============================

// Generate next chapter based on user choice
export function nextChapter(storyId, choice) {
  return request(`/stories/${storyId}/chapters/`, {
    method: 'POST',
    body: JSON.stringify({ choice })
  })
}

// ===============================
// AI REVIEW AGENT
// ===============================

// Review chapter consistency
export function reviewChapter(storyId, chapterId) {
  return request(
    `/stories/${storyId}/chapters/${chapterId}/review/`,
    {
      method: 'POST'
    }
  )
}

// ===============================
// RAG STORY MEMORY
// ===============================

// Retrieve relevant story memory
export function getStoryMemory(storyId, query = '') {
  const search = query
    ? `?q=${encodeURIComponent(query)}`
    : ''

  return request(`/stories/${storyId}/memory/${search}`)
}

// Export API URL
export { API_URL }
// Planning Agent: generate, retrieve, and approve a persisted outline.
export function generateOutline(storyId) {
  return request(`/stories/${storyId}/outline/`, { method: 'POST' })
}
export function getOutline(storyId) {
  return request(`/stories/${storyId}/outline/`)
}
export function approveStoryOutline(storyId, outline) {
  return request(`/stories/${storyId}/outline/approve/`, {
    method: 'POST', body: JSON.stringify({ outline }),
  })
}

export function generateStoryboardImage(prompt, steps = 4) {
  return request('/storyboard/generate/', {
    method: 'POST',
    body: JSON.stringify({
      prompt,
      steps,
    }),
  })
}