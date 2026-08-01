import { useCallback, useState } from 'react'

export function useJournalDraft(key) {
  const [savedDraft] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : null
    } catch { return null }
  })

  const saveDraft = useCallback((value) => {
    try { localStorage.setItem(key, JSON.stringify({ ...value, savedAt: new Date().toISOString() })) } catch { /* storage is optional */ }
  }, [key])

  const clearDraft = useCallback(() => {
    try { localStorage.removeItem(key) } catch { /* storage is optional */ }
  }, [key])

  return { savedDraft, saveDraft, clearDraft }
}

