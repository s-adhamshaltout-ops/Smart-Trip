import { useContext, useEffect, useRef, useState } from 'react'

import { TripContext } from '../context/tripContext'
import { TRIP_ACTIONS } from '../context/tripReducer'

export default function ConflictModal() {
  const { state, dispatch } = useContext(TripContext)

  const dialogRef = useRef(null)
  const firstButtonRef = useRef(null)
  const previousFocusRef = useRef(null)

  const [dismissedSignature, setDismissedSignature] = useState('')

  const conflicts = state.conflicts || []

  const conflictSignature = conflicts
    .map((conflict, index) => conflict.id || `conflict-${index}`)
    .join('|')

  const isVisible =
    conflicts.length > 0 &&
    dismissedSignature !== conflictSignature

  useEffect(() => {
    if (!isVisible) return

    previousFocusRef.current = document.activeElement

    firstButtonRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setDismissedSignature(conflictSignature)
        return
      }

      if (event.key !== 'Tab') return

      const focusableElements =
        dialogRef.current?.querySelectorAll(
          'button:not([disabled])',
        )

      if (!focusableElements?.length) return

      const firstElement = focusableElements[0]
      const lastElement =
        focusableElements[focusableElements.length - 1]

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
  }, [isVisible, conflictSignature])

  const handleResolve = (conflictId, resolution) => {
    dispatch({
      type: TRIP_ACTIONS.RESOLVE_CONFLICT,
      payload: {
        conflictId,
        resolution,
      },
    })
  }

  const handleClose = () => {
    setDismissedSignature(conflictSignature)
  }

  const getConflictDetails = (conflict) => {
    const payload = conflict.payload

    if (payload?.activity?.title) {
      return `Activity: ${payload.activity.title}`
    }

    if (payload?.title) {
      return `Title: ${payload.title}`
    }

    if (payload?.updates) {
      return 'An existing item was updated.'
    }

    return 'One of your changes could not be synchronized.'
  }

  if (!isVisible) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="conflict-modal-title"
        aria-describedby="conflict-modal-description"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2
              id="conflict-modal-title"
              className="text-xl font-bold text-gray-900 dark:text-white"
            >
              Synchronization Conflicts
            </h2>

            <p
              id="conflict-modal-description"
              className="mt-2 text-sm text-gray-600 dark:text-gray-300"
            >
              Some changes could not be synchronized with the
              server. Choose which version you want to keep.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close conflict dialog"
            className="rounded-lg px-3 py-1 text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:hover:bg-gray-800"
          >
            ✕
          </button>
        </div>

        <div className="max-h-80 space-y-4 overflow-y-auto">
          {conflicts.map((conflict, index) => (
            <div
              key={conflict.id || index}
              className="rounded-lg border border-orange-300 bg-orange-50 p-4 dark:border-orange-700 dark:bg-orange-950/30"
            >
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  Conflict {index + 1}
                </h3>

                <span className="rounded-full bg-orange-200 px-2 py-1 text-xs font-medium text-orange-800 dark:bg-orange-900 dark:text-orange-200">
                  Pending
                </span>
              </div>

              <p className="text-sm text-gray-700 dark:text-gray-300">
                {conflict.message ||
                  'A synchronization conflict occurred.'}
              </p>

              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                {getConflictDetails(conflict)}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  ref={index === 0 ? firstButtonRef : null}
                  type="button"
                  onClick={() =>
                    handleResolve(conflict.id, 'keep-local')
                  }
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Keep My Version
                </button>

                <button
                  type="button"
                  disabled={!conflict.serverTrip}
                  onClick={() =>
                    handleResolve(conflict.id, 'use-server')
                  }
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  Use Server Version
                </button>
              </div>

              {!conflict.serverTrip && (
                <p className="mt-2 text-xs text-orange-700 dark:text-orange-300">
                  Server version is unavailable for this conflict.
                </p>
              )}
            </div>
          ))}
        </div>

        <p className="mt-5 text-xs text-gray-500 dark:text-gray-400">
          Choose a version to resolve each conflict. Closing this
          dialog will not delete your conflicts.
        </p>
      </section>
    </div>
  )
}