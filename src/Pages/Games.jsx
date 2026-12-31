// Games: the home screen. Lists upcoming games, soonest first, and updates by
// itself as people post, join and cancel.
import './Games.css'

import { Link } from 'react-router-dom'

import { SpotDots } from '../components/SpotDots'
import { EmptyMessage, ErrorMessage, Loading } from '../components/ScreenMessage'
import { activityIcon, activityLabel, formatStart, gameState, isListed, statusText } from '../games/gameHelpers'
import { useGames, useNow } from '../games/useGames'

export const Games = () => {
    const { games, error, retry } = useGames()
    const now = useNow()

    return (
        <>
            <h1>Games</h1>
            <GameList games={games} error={error} retry={retry} now={now} />
        </>
    )
}

const GameList = ({ games, error, retry, now }) => {
    if (error) return <ErrorMessage message={error} onRetry={retry} />
    if (!games) return <Loading>Loading games…</Loading>

    // Filtered here as well as in the query, so games drop off as time passes
    // even though nothing in the database changed.
    const listed = games.filter((game) => isListed(game, now))
    if (listed.length === 0) {
        return (
            <EmptyMessage title='No games yet'>
                <p>Be the first to get one going.</p>
                <Link className='btn' to='/games/new'>New game</Link>
            </EmptyMessage>
        )
    }

    return (
        <ul className='game-list'>
            {listed.map((game) => (
                <li key={game.id}>
                    <Link className='game-card' to={`/games/${game.id}`}>
                        <span className='game-card-top'>
                            <strong><span aria-hidden='true'>{activityIcon(game)} </span>{activityLabel(game)}</strong>
                            <span className='game-status' data-state={gameState(game, now)}>{statusText(game, now)}</span>
                        </span>
                        <span>{formatStart(game.startsAt.toDate(), now)}</span>
                        {game.status === 'open' && <SpotDots taken={game.playerCount} total={game.maxPlayers} />}
                        <span className='game-host'>Hosted by {game.hostUsername}</span>
                    </Link>
                </li>
            ))}
        </ul>
    )
}
