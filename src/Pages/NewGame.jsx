// New game: posts a game with the signed-in student as host and first player.
import './Games.css'

import { useNavigate } from 'react-router-dom'

import { useAuth } from '../auth/AuthContext'
import { GameForm } from '../components/GameForm'
import { db } from '../firebase'
import { EMPTY_FORM } from '../games/gameHelpers'
import { createGame } from '../games/gamesApi'

export const NewGame = () => {
    const { user, profile } = useAuth()
    const navigate = useNavigate()

    const save = async (values) => {
        const gameId = await createGame(db, { uid: user.uid, username: profile.username }, values)
        // replace: pressing Back goes to the list, not to a form for a game
        // that's already posted.
        navigate(`/games/${gameId}`, { replace: true })
    }

    return (
        <>
            <h1>New game</h1>
            <GameForm initialValues={EMPTY_FORM} saveLabel='Post game' savingLabel='Posting…' onSave={save} />
        </>
    )
}
