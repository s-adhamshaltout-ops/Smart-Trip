import { useEffect } from 'react'

export default function Toast({
  message,
  type = 'error',
  onClose,
  duration = 4000,
}) {
  useEffect(() => {
    if (!message) return

    const timer = window.setTimeout(() => {
      onClose?.()
    }, duration)

    return () => {
      window.clearTimeout(timer)
    }
  }, [message, duration, onClose])

  if (!message) return null

  const styles = {
    error: 'border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200',
    success: 'border-green-300 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-200',
    warning: 'border-yellow-300 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-200',
    info: 'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200',
  }

  return (
    <div
      className="fixed right-5 top-5 z-[100] w-full max-w-sm"
      aria-live="assertive"
      aria-atomic="true"
    >
      <div
        role={type === 'error' ? 'alert' : 'status'}
        className={`flex items-start justify-between gap-4 rounded-xl border p-4 shadow-lg ${styles[type] || styles.error}`}
      >
        <p className="text-sm font-medium">
          {message}
        </p>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className="rounded px-2 font-bold hover:bg-black/5 focus:outline-none focus:ring-2 focus:ring-current"
        >
          ×
        </button>
      </div>
    </div>
  )
}