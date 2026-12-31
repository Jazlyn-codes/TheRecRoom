// Plain functions about games: what state a game is in, how to describe it,
// and whether the form is filled in correctly. No Firebase and no React here,
// so tests can check them instantly (see tests/gameHelpers.test.js).
import {
  ACTIVITIES,
  CUSTOM_NAME_MAX,
  HOURS_LISTED_AFTER_START,
  MAX_DAYS_AHEAD,
  MAX_PLAYERS,
  MIN_PLAYERS,
  NOTE_MAX,
} from './gameModel'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

export function activityLabel(game) {
  if (game.activity === 'other') return game.customName
  return ACTIVITIES.find((a) => a.id === game.activity)?.label ?? 'Game'
}

export function activityIcon(game) {
  return ACTIVITIES.find((a) => a.id === game.activity)?.icon ?? '✨'
}

export function spotsLeft(game) {
  return game.maxPlayers - game.playerCount
}

// One word for where a game is in its life, so every screen agrees:
// 'removed' | 'cancelled' | 'over' | 'started' | 'full' | 'open'
export function gameState(game, now) {
  if (game.status !== 'open') return game.status
  const startsAt = game.startsAt.toMillis()
  if (startsAt + HOURS_LISTED_AFTER_START * HOUR <= now) return 'over'
  if (startsAt <= now) return 'started'
  return spotsLeft(game) > 0 ? 'open' : 'full'
}

// The short text shown next to a game.
export function statusText(game, now) {
  const state = gameState(game, now)
  if (state === 'open') {
    const left = spotsLeft(game)
    return left === 1 ? '1 spot left' : `${left} spots left`
  }
  return {
    full: 'Full',
    started: 'Started · come watch',
    over: 'Finished',
    cancelled: 'Cancelled',
    removed: 'Removed',
  }[state]
}

export function isListed(game, now) {
  const state = gameState(game, now)
  // Cancelled games stay until their start time so people who joined find out.
  if (state === 'cancelled') return game.startsAt.toMillis() > now
  return state !== 'removed' && state !== 'over'
}

// "Today, 6:00 PM", "Tomorrow, 6:00 PM" or "Wed, Dec 30, 6:00 PM".
export function formatStart(date, now) {
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  if (date.toDateString() === new Date(now).toDateString()) return `Today, ${time}`
  if (date.toDateString() === tomorrow.toDateString()) return `Tomorrow, ${time}`
  const day = date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
  return `${day}, ${time}`
}

// The format <input type="datetime-local"> needs: "2026-12-30T18:00" in the
// person's own time zone. (toISOString() would give UTC, hours off.)
export function toInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    + `T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export const EMPTY_FORM = { activity: '', customName: '', startsAt: '', maxPlayers: '4', note: '' }

// Turns a saved game back into form values, for the Edit screen.
export function toFormValues(game) {
  return {
    activity: game.activity,
    customName: game.customName ?? '',
    startsAt: toInputValue(game.startsAt.toDate()),
    maxPlayers: String(game.maxPlayers),
    note: game.note ?? '',
  }
}

// Returns { fieldName: message } for every problem; empty means all good.
// These checks only give quick, friendly feedback. firestore.rules repeats
// them, because this code can be skipped with the browser dev tools.
export function validateGameForm(values, now) {
  const errors = {}
  const customName = values.customName.trim()

  if (!ACTIVITIES.some((a) => a.id === values.activity)) {
    errors.activity = 'Choose an activity.'
  } else if (values.activity === 'other') {
    if (!customName) errors.customName = 'Give your activity a name.'
    else if (customName.length > CUSTOM_NAME_MAX) errors.customName = `Keep the name to ${CUSTOM_NAME_MAX} characters or fewer.`
  }

  const startsAt = new Date(values.startsAt).getTime()
  if (Number.isNaN(startsAt)) errors.startsAt = 'Choose a date and time.'
  else if (startsAt <= now) errors.startsAt = 'Choose a time in the future.'
  else if (startsAt > now + MAX_DAYS_AHEAD * DAY) errors.startsAt = `Choose a time in the next ${MAX_DAYS_AHEAD} days.`

  const maxPlayers = Number(values.maxPlayers)
  if (!Number.isInteger(maxPlayers) || maxPlayers < MIN_PLAYERS || maxPlayers > MAX_PLAYERS) {
    errors.maxPlayers = `Choose between ${MIN_PLAYERS} and ${MAX_PLAYERS} players.`
  }

  if (values.note.trim().length > NOTE_MAX) errors.note = `Keep the note to ${NOTE_MAX} characters or fewer.`
  return errors
}
