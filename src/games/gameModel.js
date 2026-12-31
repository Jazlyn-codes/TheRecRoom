// The shape of a game: the activities students can pick and the limits on
// each field. The Games screens use these for the form, and
// firestore.rules enforces the same limits on the server. Rules can't import
// JavaScript, so the values are repeated there; a test checks the activity
// lists match.

// `id` is what's stored in Firestore; `label` and `icon` are what people see. Keeping
// them separate means we can reword a label later without breaking saved games.
export const ACTIVITIES = [
  { id: 'pool', label: 'Pool', icon: '🎱' },
  { id: 'ping_pong', label: 'Ping Pong', icon: '🏓' },
  { id: 'foosball', label: 'Foosball', icon: '⚽' },
  { id: 'air_hockey', label: 'Air Hockey', icon: '🏒' },
  { id: 'cards', label: 'Cards', icon: '🃏' },
  { id: 'video_games', label: 'Video Games', icon: '🎮' },
  { id: 'board_games', label: 'Board Games', icon: '🎲' },
  { id: 'other', label: 'Other', icon: '✨' },
]

export const CUSTOM_NAME_MAX = 30
export const NOTE_MAX = 140
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 16
export const MAX_DAYS_AHEAD = 14
// How long a game stays in the list after it starts, so newcomers can find it
// and come watch. Joining still closes at the start time.
export const HOURS_LISTED_AFTER_START = 1
