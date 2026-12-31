// The message shown in place of a screen's content while it's loading, when
// there's nothing to show, or when something went wrong. Shared so all the
// screens handle those three moments the same way.
export const Loading = ({ children }) => (
    <p className='screen-message' role='status'>{children}</p>
)

export const ErrorMessage = ({ message, onRetry }) => (
    <div className='screen-message' role='alert'>
        <p>{message}</p>
        <button type='button' className='btn secondary' onClick={onRetry}>Try again</button>
    </div>
)

export const EmptyMessage = ({ title, children }) => (
    <div className='screen-message'>
        <h2>{title}</h2>
        {children}
    </div>
)
