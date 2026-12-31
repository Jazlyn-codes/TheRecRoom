// Game details: when it is, who's going, and the buttons for what this person
// can do. Players can join or leave; the host can edit, cancel, or remove.
//
// Hiding a button isn't security. firestore.rules decides who may do what.
import './Games.css'

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { useAuth } from '../auth/AuthContext'
import { EmptyMessage, ErrorMessage, Loading } from '../components/ScreenMessage'
import { SpotDots } from '../components/SpotDots'
import { db } from '../firebase'
import { friendlyError } from '../firebaseErrors'
import { activityIcon, activityLabel, formatStart, gameState, statusText } from '../games/gameHelpers'
import { cancelGame, joinGame, leaveGame, removeGame } from '../games/gamesApi'
import { useGame, useNow } from '../games/useGames'

export const GameDetails = () => {
    const { gameId } = useParams()
    // key: opening a different game starts this screen fresh, so the previous
    // game's details never flash up under the new address.
    return <Details key={gameId} gameId={gameId} />
}

const Details = ({ gameId }) => {
    const { user } = useAuth()
    const { game, players, error, retry } = useGame(gameId)
    const now = useNow()

    if (error) return <ErrorMessage message={error} onRetry={retry} />
    if (game === undefined || (game && !players)) return <Loading>Loading game…</Loading>
    if (!game || game.status === 'removed') {
        return (
            <EmptyMessage title='Game not found'>
                <p>It may have been removed by the host.</p>
                <Link className='btn secondary' to='/'>Back to games</Link>
            </EmptyMessage>
        )
    }

    const state = gameState(game, now)
    return (
        <>
            <Link className='back-link' to='/'>← Games</Link>
            <h1><span aria-hidden='true'>{activityIcon(game)} </span>{activityLabel(game)}</h1>
            <span className='game-status' data-state={state}>{statusText(game, now)}</span>
            <div className='game-facts'>
                <p>{formatStart(game.startsAt.toDate(), now)}</p>
                <p>Hosted by {game.hostUsername}</p>
            </div>
            {game.note && <p className='game-note'>{game.note}</p>}

            <h2>Who's going ({game.playerCount} of {game.maxPlayers})</h2>
            {game.status === 'open' && <SpotDots taken={game.playerCount} total={game.maxPlayers} />}
            <ul className='player-list'>
                {players.map((player) => (
                    <li key={player.id}>
                        {player.username}
                        {player.id === game.hostUid && ' (host)'}
                        {player.id === user.uid && ' (you)'}
                    </li>
                ))}
            </ul>

            <Actions game={game} state={state} now={now} joined={players.some((p) => p.id === user.uid)} />
        </>
    )
}

const Actions = ({ game, state, now, joined }) => {
    const { user, profile } = useAuth()
    const navigate = useNavigate()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [confirming, setConfirming] = useState(false)
    const [justJoined, setJustJoined] = useState(false)

    // Clears the joined message after a moment. The cleanup stops the timer if they
    // leave this screen first.
    useEffect(() => {
        if (!justJoined) return
        const timer = setTimeout(() => setJustJoined(false), 3000)
        return () => clearTimeout(timer)
    }, [justJoined])

    // Runs one button's action: blocks double taps and shows any problem.
    // The listeners update the screen afterwards, so there's nothing to reload.
    const run = async (action) => {
        setBusy(true)
        setError('')
        try {
            await action()
        } catch (err) {
            setError(friendlyError(err))
        } finally {
            setBusy(false)
            setConfirming(false)
        }
    }

    const isHost = game.hostUid === user.uid
    const upcoming = state === 'open' || state === 'full'
    let buttons = null

    if (isHost && upcoming && confirming) {
        buttons = (
            <div role='group' aria-labelledby='confirm-cancel'>
                <p id='confirm-cancel' className='game-hint'>Cancel this game? This can't be undone.</p>
                <button type='button' className='btn danger' disabled={busy} onClick={() => run(() => cancelGame(db, game.id))}>
                    {busy ? 'Cancelling…' : 'Yes, cancel game'}
                </button>
                <button type='button' className='btn secondary' disabled={busy} autoFocus onClick={() => setConfirming(false)}>Keep game</button>
            </div>
        )
    } else if (isHost && upcoming) {
        buttons = (
            <>
                <Link className='btn secondary' to={`/games/${game.id}/edit`}>Edit game</Link>
                <button type='button' className='btn danger' onClick={() => setConfirming(true)}>Cancel game</button>
            </>
        )
    } else if (isHost && state === 'cancelled' && game.startsAt.toMillis() > now) {
        // Only offered when nobody else joined: otherwise the game would vanish
        // on players who don't know it's off. The rules enforce this too.
        buttons = game.playerCount === 1
            ? (
                <button type='button' className='btn danger' disabled={busy}
                    onClick={() => run(async () => { await removeGame(db, game.id); navigate('/', { replace: true }) })}>
                    {busy ? 'Removing…' : 'Remove from list now'}
                </button>
            )
            : <p className='game-hint'>This stays in the list until its start time, so players can see it's cancelled.</p>
    } else if (joined && !isHost && upcoming) {
        buttons = (
            <button type='button' className='btn secondary' disabled={busy} onClick={() => run(() => leaveGame(db, game.id, user.uid))}>
                {busy ? 'Leaving…' : 'Leave game'}
            </button>
        )
    } else if (state === 'open') {
        buttons = (
            <button type='button' className='btn' disabled={busy}
                onClick={() => run(async () => {
                    await joinGame(db, game.id, { uid: user.uid, username: profile.username })
                    setJustJoined(true)
                })}>
                {busy ? 'Joining…' : 'Join game'}
            </button>
        )
    } else if (state === 'full') {
        buttons = <p className='game-hint'>This game is full. If someone leaves, you can join here.</p>
    } else if (state === 'started' && !joined) {
        buttons = <p className='game-hint'>Joining has closed, but you can still come by, watch and say hi.</p>
    }

    return (
        <>
            {/* The role=status wrapper is always there, because screen readers only
                announce changes inside one they already know about. */}
            <div role='status'>
                {justJoined && joined && <p className='joined-message'>Game successfully joined</p>}
            </div>
            {buttons}
            {error && <p className='form-error' role='alert'>{error}</p>}
        </>
    )
}
