// The game form, shared by New game and Edit game so both have the same
// fields and checks. The page decides what saving does, through `onSave`.
import { useState } from 'react'

import { friendlyError } from '../firebaseErrors'
import { toInputValue, validateGameForm } from '../games/gameHelpers'
import {
    ACTIVITIES, CUSTOM_NAME_MAX, MAX_DAYS_AHEAD, MAX_PLAYERS, MIN_PLAYERS, NOTE_MAX,
} from '../games/gameModel'

const DAY = 24 * 60 * 60 * 1000

// A label, its input, and its problem (if any). The ids link them, so a screen
// reader reads the problem out together with the field.
const Field = ({ id, label, error, children }) => (
    <div className='field'>
        <label htmlFor={id}>{label}</label>
        {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-error` : undefined })}
        {error && <p id={`${id}-error`} className='form-error'>{error}</p>}
    </div>
)

// Every activity as a tile, so picking one takes a single tap. They're real
// radio buttons underneath, so arrow keys and screen readers work as usual.
const ActivityPicker = ({ value, onChange, error }) => (
    <fieldset className='activity-picker' aria-describedby={error ? 'activity-error' : undefined}>
        <legend>Activity</legend>
        <div className='activity-tiles'>
            {ACTIVITIES.map((a) => (
                <label key={a.id} className='activity-tile'>
                    <input type='radio' name='activity' value={a.id} checked={value === a.id} onChange={onChange} />
                    <span className='activity-icon' aria-hidden='true'>{a.icon}</span>
                    {a.label}
                </label>
            ))}
        </div>
        {error && <p id='activity-error' className='form-error'>{error}</p>}
    </fieldset>
)

export const GameForm = ({ initialValues, minPlayers = MIN_PLAYERS, saveLabel, savingLabel, onSave }) => {
    const [values, setValues] = useState(initialValues)
    const [errors, setErrors] = useState({})
    const [saveError, setSaveError] = useState('')
    // Stops a double tap from posting the same game twice.
    const [saving, setSaving] = useState(false)
    // Limits for the date picker, worked out once when the form opens.
    const [range] = useState(() => ({
        min: toInputValue(new Date()),
        max: toInputValue(new Date(Date.now() + MAX_DAYS_AHEAD * DAY)),
    }))

    const change = (field) => (event) => {
        setValues({ ...values, [field]: event.target.value })
        // The old message may no longer be true; saving checks it again.
        setErrors({ ...errors, [field]: undefined })
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        const found = validateGameForm(values, Date.now())
        setErrors(found)
        setSaveError('')
        const [firstProblem] = Object.keys(found)
        if (firstProblem) {
            // On a phone the problem may be scrolled out of view; focusing the
            // field brings it back.
            const field = event.currentTarget.elements[firstProblem]
            // The activity tiles share one name, so they come back as a group.
            const target = field instanceof RadioNodeList ? field[0] : field
            target?.focus()
            return
        }

        setSaving(true)
        try {
            await onSave(values) // moves to another page when it works
        } catch (err) {
            // Everything typed stays in the form, ready to try again.
            setSaveError(friendlyError(err))
            setSaving(false)
        }
    }

    const playerOptions = []
    for (let n = minPlayers; n <= MAX_PLAYERS; n++) playerOptions.push(n)

    return (
        // noValidate: we show our own messages, which look the same everywhere.
        <form className='game-form' onSubmit={handleSubmit} noValidate>
            <ActivityPicker value={values.activity} onChange={change('activity')} error={errors.activity} />

            {values.activity === 'other' && (
                <Field id='customName' label='What are you playing?' error={errors.customName}>
                    {(props) => (
                        <input {...props} type='text' maxLength={CUSTOM_NAME_MAX} autoComplete='off'
                            value={values.customName} onChange={change('customName')} />
                    )}
                </Field>
            )}

            <Field id='startsAt' label='Date and time' error={errors.startsAt}>
                {(props) => (
                    <input {...props} type='datetime-local' min={range.min} max={range.max}
                        value={values.startsAt} onChange={change('startsAt')} />
                )}
            </Field>

            <Field id='maxPlayers' label='Max players, including you' error={errors.maxPlayers}>
                {(props) => (
                    <select {...props} value={values.maxPlayers} onChange={change('maxPlayers')}>
                        {playerOptions.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                )}
            </Field>

            <Field id='note' label='Note (optional)' error={errors.note}>
                {(props) => (
                    <textarea {...props} maxLength={NOTE_MAX} placeholder='e.g. Beginners welcome'
                        value={values.note} onChange={change('note')} />
                )}
            </Field>

            <div>
                {saveError && <p className='form-error' role='alert'>{saveError}</p>}
                <button type='submit' className='btn' disabled={saving}>{saving ? savingLabel : saveLabel}</button>
            </div>
        </form>
    )
}
