// The shape of a game: the activities students can pick and the limits on
// each field. The Games screens (part 2) will use these for the form, and
// firestore.rules enforces the same limits on the server. Rules can't import
// JavaScript, so the values are repeated there; a test checks the activity
// lists match.

// `id` is what's stored in Firestore; `label` is what people see. Keeping
// them separate means we can reword a label later without breaking saved games.
export const ACTIVITIES = [
  { id: 'pool', label: 'Pool' },
  { id: 'ping_pong', label: 'Ping Pong' },
  { id: 'foosball', label: 'Foosball' },
  { id: 'air_hockey', label: 'Air Hockey' },
  { id: 'cards', label: 'Cards' },
  { id: 'video_games', label: 'Video Games' },
  { id: 'board_games', label: 'Board Games' },
  { id: 'other', label: 'Other' },
]

export const CUSTOM_NAME_MAX = 30
export const NOTE_MAX = 140
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 16
export const MAX_DAYS_AHEAD = 14
