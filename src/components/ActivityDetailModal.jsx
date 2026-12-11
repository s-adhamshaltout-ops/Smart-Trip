import { useEffect, useRef, useState } from 'react'

const CATEGORIES = [
  'Food',
  'Transit',
  'Sightseeing',
  'Hotel',
  'Shopping',
]

function ActivityDetailModal({ isOpen, activity, onClose, onSave }) {
  if (!isOpen) return null

  return (
    <ActivityDetailForm
      key={activity?.id || 'new-activity'}
      activity={activity}
      onClose={onClose}
      onSave={onSave}
    />
  )
}

function ActivityDetailForm({ activity, onClose, onSave }) {
  const dialogRef = useRef(null)
  const titleInputRef = useRef(null)
  const previousFocusRef = useRef(null)

  const [form, setForm] = useState(() => ({
    title: activity?.title || '',
    notes: activity?.notes || '',
    duration: activity?.duration || 60,
    cost: activity?.cost ?? 0,
    tags: activity?.tags || [],
  }))

  const [error, setError] = useState('')

  useEffect(() => {
    previousFocusRef.current = document.activeElement

    titleInputRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key !== 'Tab') return

      const focusableElements = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled])',
      )

      if (!focusableElements?.length) return

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]

      if (
        event.shiftKey &&
        document.activeElement === firstElement
      ) {
        event.preventDefault()
        lastElement.focus()
      } else if (
        !event.shiftKey &&
        document.activeElement === lastElement
      ) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)

      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus()
      }
    }
  }, [onClose])

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))

    setError('')
  }

  const toggleCategory = (category) => {
    setForm((previous) => ({
      ...previous,
      tags: previous.tags.includes(category)
        ? previous.tags.filter((tag) => tag !== category)
        : [...previous.tags, category],
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    if (!form.title.trim()) {
      setError('Activity title is required.')
      titleInputRef.current?.focus()
      return
    }

    if (Number(form.duration) <= 0) {
      setError('Duration must be greater than zero.')
      return
    }

    if (Number(form.cost) < 0) {
      setError('Cost cannot be negative.')
      return
    }

    setError('')

    onSave({
      ...form,
      title: form.title.trim(),
      duration: Number(form.duration),
      cost: Number(form.cost),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-modal-title"
        aria-describedby="activity-modal-description"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl dark:bg-slate-900"
      >
        <h2
          id="activity-modal-title"
          className="mb-2 text-2xl font-bold dark:text-white"
        >
          {activity ? 'Edit Activity' : 'Add Activity'}
        </h2>

        <p
          id="activity-modal-description"
          className="mb-6 text-sm text-slate-500 dark:text-slate-400"
        >
          Enter the activity details below.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="activity-title"
              className="mb-2 block text-sm font-medium dark:text-white"
            >
              Activity Title
            </label>

            <input
              ref={titleInputRef}
              id="activity-title"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Enter activity title"
              className="w-full rounded-lg border p-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              required
            />
          </div>

          <div>
            <label
              htmlFor="activity-notes"
              className="mb-2 block text-sm font-medium dark:text-white"
            >
              Notes / Description
            </label>

            <textarea
              id="activity-notes"
              name="notes"
              value={form.notes}
              onChange={handleChange}
              placeholder="Enter activity details"
              rows="3"
              className="w-full rounded-lg border p-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="activity-duration"
              className="mb-2 block text-sm font-medium dark:text-white"
            >
              Duration (Minutes)
            </label>

            <input
              id="activity-duration"
              type="number"
              name="duration"
              min="1"
              value={form.duration}
              onChange={handleChange}
              className="w-full rounded-lg border p-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              required
            />
          </div>

          <div>
            <label
              htmlFor="activity-cost"
              className="mb-2 block text-sm font-medium dark:text-white"
            >
              Estimated Cost (EGP)
            </label>

            <input
              id="activity-cost"
              type="number"
              name="cost"
              min="0"
              step="0.01"
              value={form.cost}
              onChange={handleChange}
              className="w-full rounded-lg border p-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <fieldset>
            <legend className="mb-3 text-sm font-medium dark:text-white">
              Category Tags
            </legend>

            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((category) => (
                <button
                  type="button"
                  key={category}
                  onClick={() => toggleCategory(category)}
                  aria-pressed={form.tags.includes(category)}
                  className={`rounded-lg px-3 py-2 text-sm ${
                    form.tags.includes(category)
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-white'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </fieldset>

          {error && (
            <p
              role="alert"
              aria-live="assertive"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-5 py-2 dark:border-slate-700 dark:text-white"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
            >
              Save Activity
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default ActivityDetailModal