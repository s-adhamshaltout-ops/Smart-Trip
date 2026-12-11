import { memo } from 'react'

const EXCHANGE_RATES = {
  EGP: 1,
  USD: 50,
  EUR: 54,
}

function formatCurrency(amount, currency) {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount / (EXCHANGE_RATES[currency] || 1))
  } catch {
    return `${Number(amount || 0).toFixed(2)} ${currency}`
  }
}

function formatDuration(duration) {
  const minutes = Number(duration || 0)
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours === 0) {
    return `${remainingMinutes} minutes`
  }

  if (remainingMinutes === 0) {
    return `${hours} hours`
  }

  return `${hours}h ${remainingMinutes}m`
}

function ActivityCard({
  activity,
  dayId,
  currency,
  isDragging,
  activityIndex,
  activityCount,
  availableDays = [],
  onEdit,
  onDelete,
  onDragStart,
  onDragEnd,
  onDrop,
  onMoveActivity,
}) {
  const otherDays = availableDays.filter(
    (day) => day.id !== dayId,
  )

  const handleMoveToDay = (event) => {
    const targetDayId = event.target.value

    if (!targetDayId) return

    const targetDay = availableDays.find(
      (day) => day.id === targetDayId,
    )

    if (!targetDay) return

    onMoveActivity(
      activity.id,
      dayId,
      targetDayId,
      targetDay.activities.length,
    )

    event.target.value = ''
  }

  return (
    <article
      draggable
      onDragStart={(event) =>
        onDragStart(event, activity, dayId)
      }
      onDragEnd={onDragEnd}
      onDrop={(event) => {
        event.stopPropagation()
        onDrop(event, dayId , activityIndex)
      }}
      aria-label={`Activity: ${activity.title}`}
      className={`rounded-lg bg-slate-50 p-4 transition-all dark:bg-slate-800 ${
        isDragging
          ? 'scale-95 opacity-40'
          : 'opacity-100'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onEdit(activity, dayId)}
          aria-label={`View or edit ${activity.title}`}
          className="rounded text-left font-semibold text-slate-800 hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:text-white"
        >
          {activity.title}
        </button>

        <span
          className="cursor-grab text-xl text-slate-400"
          aria-hidden="true"
          title="Drag to move activity"
        >
          ⠿
        </span>
      </div>

      {activity.notes && (
        <p className="mt-2 break-words text-sm text-slate-500 dark:text-slate-400">
          {activity.notes}
        </p>
      )}

      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
        <span className="font-medium">Duration:</span>{' '}
        {formatDuration(activity.duration)}
      </p>

      <p className="text-sm text-slate-600 dark:text-slate-300">
        <span className="font-medium">Cost:</span>{' '}
        {formatCurrency(
          Number(activity.cost || 0),
          currency,
        )}
      </p>

      {activity.tags?.length > 0 && (
        <div
          className="mt-3 flex flex-wrap gap-2"
          aria-label="Activity categories"
        >
          {activity.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-3 dark:border-slate-700">
        <button
          type="button"
          onClick={() => onEdit(activity, dayId)}
          aria-label={`Edit ${activity.title}`}
          className="rounded text-sm font-medium text-blue-600 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Edit
        </button>

        <button
          type="button"
          onClick={() => onDelete(activity.id)}
          aria-label={`Delete ${activity.title}`}
          className="rounded text-sm font-medium text-red-600 hover:underline focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
        >
          Delete
        </button>

        <button
          type="button"
          disabled={activityIndex === 0}
          onClick={() =>
            onMoveActivity(
              activity.id,
              dayId,
              dayId,
              activityIndex - 1,
            )
          }
          aria-label={`Move ${activity.title} up`}
          className="rounded text-sm font-medium text-slate-700 hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200"
        >
          Move Up
        </button>

        <button
          type="button"
          disabled={activityIndex === activityCount - 1}
          onClick={() =>
            onMoveActivity(
              activity.id,
              dayId,
              dayId,
              activityIndex + 2,
            )
          }
          aria-label={`Move ${activity.title} down`}
          className="rounded text-sm font-medium text-slate-700 hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200"
        >
          Move Down
        </button>
      </div>

      {otherDays.length > 0 && (
        <div className="mt-3">
          <label
            htmlFor={`move-activity-${activity.id}`}
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Move to another day
          </label>

          <select
            id={`move-activity-${activity.id}`}
            defaultValue=""
            onChange={handleMoveToDay}
            className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="" disabled>
              Select a day
            </option>

            {otherDays.map((day) => (
              <option key={day.id} value={day.id}>
                {day.title}
              </option>
            ))}
          </select>
        </div>
      )}
    </article>
  )
}

export default memo(ActivityCard)