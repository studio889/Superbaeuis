export const categories = ['Morning', 'Night', 'Vent', 'Dream', 'Travel', 'Letter']
export const moods = { Great: '⭐', Good: '🍃', Low: '🌧️' }
export const prompt = 'What was the highlight of the day?'
export const sampleEntries = [
  { id: '26', date: '2026-11-26', kind: 'Morning', text: 'Cards with tags and mood.', tags: ['night', 'friends'], mood: 'Great' },
  { id: '25', date: '2026-11-25', kind: 'Morning', text: 'Slept well today and I had good time with friends', tags: ['night', 'friends'], mood: 'Good' },
  { id: '24', date: '2026-11-24', kind: 'Morning', text: 'Beside the first Journal screen', tags: ['night', 'friends'], mood: 'Low' },
]
const key = 'superbae-journal-v1'

// Replace these two functions when the journal API is available.
export function readEntries() {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return Array.isArray(saved) ? saved : sampleEntries
  } catch {
    return sampleEntries
  }
}

export function saveEntries(entries) {
  localStorage.setItem(key, JSON.stringify(entries))
}
