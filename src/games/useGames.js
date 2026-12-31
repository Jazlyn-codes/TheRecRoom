// React hooks that connect the screens to the live listeners in gamesApi.js.
// Each starts listening when a screen opens and stops when it closes.
import { useEffect, useState } from 'react'

import { db } from '../firebase'
import { friendlyError } from '../firebaseErrors'
import { listenToGame, listenToGames, listenToPlayers } from './gamesApi'

// The current time, refreshed every 30 seconds. Firestore only calls us when
// data changes, and time passing isn't a data change, so without this an open
// screen would keep offering "Join" after the game started.
export function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

// undefined = still loading, matching how AuthProvider does it.
// Changing `attempt` restarts the listener: Firestore ends a listener for good
// once it reports an error, so "Try again" has to start a new one.

export function useGames() {
  const [games, setGames] = useState(undefined)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => listenToGames(
    db,
    (list) => { setGames(list); setError('') },
    (err) => setError(friendlyError(err)),
  ), [attempt])

  const retry = () => { setGames(undefined); setError(''); setAttempt((n) => n + 1) }
  return { games, error, retry }
}

// One game and its players. `game` is null when it doesn't exist.
export function useGame(gameId) {
  const [game, setGame] = useState(undefined)
  const [players, setPlayers] = useState(undefined)
  const [gameError, setGameError] = useState('')
  const [playersError, setPlayersError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // Two listeners, because players are stored in their own subcollection:
    // listening to a game doesn't include what's nested under it.
    const stopGame = listenToGame(
      db, gameId,
      (value) => { setGame(value); setGameError('') },
      (err) => setGameError(friendlyError(err)),
    )
    const stopPlayers = listenToPlayers(
      db, gameId,
      (list) => { setPlayers(list); setPlayersError('') },
      (err) => setPlayersError(friendlyError(err)),
    )
    return () => { stopGame(); stopPlayers() }
  }, [gameId, attempt])

  const retry = () => {
    setGame(undefined); setPlayers(undefined)
    setGameError(''); setPlayersError('')
    setAttempt((n) => n + 1)
  }
  return { game, players, error: gameError || playersError, retry }
}
