const KEY = 'ai-story-studio-library-v1'

export function listStories() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(data) ? data : []
  } catch { return [] }
}

export function saveStory(entry) {
  const now = new Date().toISOString()
  const record = { ...entry, id: entry.id || crypto.randomUUID(), updatedAt: now }
  const remaining = listStories().filter(item => item.id !== record.id)
  localStorage.setItem(KEY, JSON.stringify([record, ...remaining]))
  return record
}

export function removeStory(id) {
  localStorage.setItem(KEY, JSON.stringify(listStories().filter(item => item.id !== id)))
}
