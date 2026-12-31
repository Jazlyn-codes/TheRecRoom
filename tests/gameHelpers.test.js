// Unit tests for the plain game functions: states, labels, and form checks.
// No Firebase needed. Run with: npm test
import { describe, expect, test } from 'vitest'

import {
  activityLabel, formatStart, gameState, isListed, statusText, toFormValues, toInputValue, validateGameForm,
} from '../src/games/gameHelpers'

const HOUR = 60 * 60 * 1000
const NOW = new Date(2026, 11, 28, 12, 0).getTime()

// Stands in for a Firestore Timestamp.
const at = (ms) => ({ toMillis: () => ms, toDate: () => new Date(ms) })
const game = (overrides = {}) => ({
  activity: 'pool', startsAt: at(NOW + HOUR), maxPlayers: 4, playerCount: 1, status: 'open', ...overrides,
})

describe('game state and list', () => {
  test.each([
    ['open', {}, 'open', '3 spots left', true],
    ['one spot', { playerCount: 3 }, 'open', '1 spot left', true],
    ['full', { playerCount: 4 }, 'full', 'Full', true],
    ['starting right now', { startsAt: at(NOW) }, 'started', 'Started · come watch', true],
    ['59 minutes in', { startsAt: at(NOW - HOUR + 60000) }, 'started', 'Started · come watch', true],
    ['one hour in', { startsAt: at(NOW - HOUR) }, 'over', 'Finished', false],
    ['cancelled, upcoming', { status: 'cancelled' }, 'cancelled', 'Cancelled', true],
    ['cancelled, start time passed', { status: 'cancelled', startsAt: at(NOW) }, 'cancelled', 'Cancelled', false],
    ['removed', { status: 'removed' }, 'removed', 'Removed', false],
  ])('%s', (_name, overrides, state, text, listed) => {
    const g = game(overrides)
    expect(gameState(g, NOW)).toBe(state)
    expect(statusText(g, NOW)).toBe(text)
    expect(isListed(g, NOW)).toBe(listed)
  })
})

describe('labels', () => {
  test('presets use their label, "other" uses its custom name', () => {
    expect(activityLabel(game({ activity: 'ping_pong' }))).toBe('Ping Pong')
    expect(activityLabel(game({ activity: 'other', customName: 'Darts' }))).toBe('Darts')
  })

  test('start times say Today and Tomorrow', () => {
    expect(formatStart(new Date(2026, 11, 28, 18, 0), NOW)).toMatch(/^Today, /)
    expect(formatStart(new Date(2026, 11, 29, 0, 5), NOW)).toMatch(/^Tomorrow, /)
    expect(formatStart(new Date(2026, 11, 30, 18, 0), NOW)).not.toMatch(/Today|Tomorrow/)
  })
})

describe('form', () => {
  const values = (overrides = {}) => ({
    activity: 'pool', customName: '', startsAt: toInputValue(new Date(NOW + HOUR)), maxPlayers: '4', note: '', ...overrides,
  })

  test('a filled-in form has no errors', () => {
    expect(validateGameForm(values(), NOW)).toEqual({})
    expect(validateGameForm(values({ activity: 'other', customName: 'Darts' }), NOW)).toEqual({})
  })

  test.each([
    ['activity', { activity: '' }],
    ['customName', { activity: 'other', customName: '   ' }],
    ['customName', { activity: 'other', customName: 'x'.repeat(31) }],
    ['startsAt', { startsAt: '' }],
    ['startsAt', { startsAt: toInputValue(new Date(NOW - HOUR)) }],
    ['startsAt', { startsAt: toInputValue(new Date(NOW + 15 * 24 * HOUR)) }],
    ['maxPlayers', { maxPlayers: '1' }],
    ['maxPlayers', { maxPlayers: '17' }],
    ['note', { note: 'x'.repeat(141) }],
  ])('reports a problem with %s: %o', (field, overrides) => {
    expect(Object.keys(validateGameForm(values(overrides), NOW))).toEqual([field])
  })

  test('a saved game turns back into the same form values', () => {
    expect(toFormValues(game())).toEqual(values())
  })
})
