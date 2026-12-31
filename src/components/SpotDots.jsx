// A row of dots showing how full a game is: one per spot, filled when taken.
// Hidden from screen readers because the same fact is always written next to it
// ("2 spots left"); hearing sixteen dots would only get in the way.
export const SpotDots = ({ taken, total }) => (
    <span className='spot-dots' aria-hidden='true'>
        {Array.from({ length: total }, (_, i) => <span key={i} className={i < taken ? 'taken' : ''} />)}
    </span>
)
