// Tests for the route-guard order in src/auth/nextStep.js. These are plain
// functions, so no emulator is needed. Run with: npm test
import { describe, expect, test } from 'vitest'
import { isVerified, nextStep } from '../src/auth/nextStep'

const passwordUser = (emailVerified) => ({ emailVerified, providerData: [{ providerId: 'password' }] })
const googleUser = { emailVerified: false, providerData: [{ providerId: 'google.com' }] }
const profile = { username: 'skater' }

describe('isVerified', () => {
  test('email/password users need to verify', () => {
    expect(isVerified(passwordUser(false))).toBe(false)
    expect(isVerified(passwordUser(true))).toBe(true)
  })

  test('Google users always count as verified', () => {
    expect(isVerified(googleUser)).toBe(true)
  })
})

describe('nextStep', () => {
  test('signed out → Login, even if other values are set', () => {
    expect(nextStep({ user: null, verified: true, profile })).toBe('/Login')
  })

  test('not verified → verify-email, before the profile is checked', () => {
    expect(nextStep({ user: passwordUser(false), verified: false, profile: null })).toBe('/verify-email')
    expect(nextStep({ user: passwordUser(false), verified: false, profile })).toBe('/verify-email')
  })

  test('verified but no profile → choose-username', () => {
    expect(nextStep({ user: googleUser, verified: true, profile: null })).toBe('/choose-username')
  })

  test('profile still loading → wait instead of redirecting', () => {
    expect(nextStep({ user: googleUser, verified: true, profile: undefined })).toBe('loading')
  })

  test('verified with a profile → can see the page', () => {
    expect(nextStep({ user: passwordUser(true), verified: true, profile })).toBe(null)
  })

  test('waits while the sign-in token is being checked, instead of flashing the verify page', () => {
    expect(nextStep({ user: {}, verified: undefined, profile: { username: 'Skater_1' } })).toBe('loading')
  })
})
