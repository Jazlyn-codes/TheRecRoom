// Edit game: lets the host change a game that hasn't started yet.
import './Games.css'

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { useAuth } from '../auth/AuthContext'
import { GameForm } from '../components/GameForm'
import { EmptyMessage, ErrorMessage, Loading } from '../components/ScreenMessage'
import { db } from '../firebase'
import { friendlyError } from '../firebaseErrors'
import { gameState, toFormValues } from '../games/gameHelpers'
import { MIN_PLAYERS } from '../games/gameModel'
import { fetchGame, updateGame } from '../games/gamesApi'

export const EditGame = () => {
    const { gameId } = useParams()
    const { user } = useAuth()
    const navigate = useNavigate()
    const [game, setGame] = useState(undefined)
    const [editable, setEditable] = useState(false)
    const [error, setError] = useState('')
    const [attempt, setAttempt] = useState(0)

    // A one-time read, not a listener: the form only needs starting values, and
    // live updates could overwrite what the host is typing.
    useEffect(() => {
        // If the host leaves before the answer arrives, ignore it.
        let ignore = false
        fetchGame(db, gameId).then((found) => {
            if (ignore) return
            // Friendlier than letting someone fill in a form the rules refuse.
            setEditable(found?.hostUid === user.uid && ['open', 'full'].includes(gameState(found, Date.now())))
            setGame(found)
        }).catch((err) => {
            if (!ignore) setError(friendlyError(err))
        })
        return () => { ignore = true }
    }, [gameId, user.uid, attempt])

    const retry = () => { setError(''); setAttempt((n) => n + 1) }

    if (error) return <ErrorMessage message={error} onRetry={retry} />
    if (game === undefined) return <Loading>Loading game…</Loading>
    if (!editable) {
        return (
            <EmptyMessage title="This game can't be edited">
                <p>Only the host can edit a game, and only before it starts.</p>
                <Link className='btn secondary' to='/'>Back to games</Link>
            </EmptyMessage>
        )
    }

    const save = async (values) => {
        await updateGame(db, gameId, values)
        navigate(`/games/${gameId}`, { replace: true })
    }

    return (
        <>
            <Link className='back-link' to={`/games/${gameId}`} replace>← Back without saving</Link>
            <h1>Edit game</h1>
            {/* Players who already joined keep their spots, so the choices for
                max players start at how many there are. */}
            <GameForm initialValues={toFormValues(game)} minPlayers={Math.max(MIN_PLAYERS, game.playerCount)}
                saveLabel='Save changes' savingLabel='Saving…' onSave={save} />
        </>
    )
}
