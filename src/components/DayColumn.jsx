import { memo, useCallback } from 'react'
import { Virtuoso } from 'react-virtuoso'

import ActivityCard from './ActivityCard'
import InlineEditor from './InlineEditor'

function DayColumn({
  day,
  activities,
  totalCost,
  totalDuration,
  currency,
  isDragOver,
  isDragging,
  isEditing,
  onRename,
  onStartRename,
  onCancelRename,
  onArchive,
  onAddActivity,
  onDragOver,
  onDragLeave,
  onDrop,
  onActivityDragStart,
  onActivityDragEnd,
  onActivityDrop,
  onEditActivity,
  onDeleteActivity,
  availableDays = [],
  onMoveActivity,
}) {
  const formatCurrency = (amount) => {
    const rates = {
      EGP: 1,
      USD: 50,
      EUR: 54,
    }

    const convertedAmount = amount / (rates[currency] || 1)

    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(convertedAmount)
  }

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60

    if (hours === 0) return `${remainingMinutes} min`
    if (remainingMinutes === 0) return `${hours} hr`

    return `${hours} hr ${remainingMinutes} min`
  }

  const handleColumnDrop = useCallback(
    (event) => {
      if (event.target === event.currentTarget) {
        onDrop(event, day.id, day.activities.length)
      }
    },
    [day.id, day.activities.length, onDrop],
  )

  const renderActivity = (activity) => {
    const activityIndex = day.activities.findIndex(
      (item) => item.id === activity.id,
    )

    return (
      <ActivityCard
        key={activity.id}
        activity={activity}
        dayId={day.id}
        currency={currency}
        isDragging={isDragging === activity.id}
        activityIndex={activityIndex}
        activityCount={day.activities.length}
        availableDays={availableDays}
        onEdit={onEditActivity}
        onDelete={onDeleteActivity}
        onDragStart={onActivityDragStart}
        onDragEnd={onActivityDragEnd}
        onDrop={onActivityDrop}
        onMoveActivity={onMoveActivity}
      />
    )
  }

  return (
    <section
      className={`rounded-xl border p-4 shadow-sm transition ${
        isDragOver
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
          : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
      }`}
      onDragOver={(event) => onDragOver(event, day.id)}
      onDragLeave={onDragLeave}
      onDrop={handleColumnDrop}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {isEditing ? (
            <InlineEditor
              initialValue={day.title}
              onSave={(title) => onRename(day.id, title)}
              onCancel={onCancelRename}
            />
          ) : (
            <h3 className="break-words text-lg font-bold text-slate-800 dark:text-white">
              {day.title}
            </h3>
          )}

          <div className="mt-2 space-y-1 text-sm text-slate-500 dark:text-slate-400">
            <p>Duration: {formatDuration(totalDuration)}</p>

            <p>Estimated Cost: {formatCurrency(totalCost)}</p>

            <p>Activities: {activities.length}</p>
          </div>

          {totalDuration > 720 && (
            <p
              role="alert"
              className="mt-2 rounded-lg bg-red-100 px-3 py-2 text-sm font-medium text-red-700 dark:bg-red-950 dark:text-red-300"
            >
              ⚠️ Overpacked Day
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col gap-2">
          <button
            type="button"
            onClick={() => onStartRename(day.id)}
            className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-white"
            aria-label={`Rename ${day.title}`}
          >
            Rename
          </button>

          <button
            type="button"
            onClick={() => onArchive(day.id)}
            className="rounded-lg bg-red-100 px-3 py-1.5 text-sm text-red-700 hover:bg-red-200 dark:bg-red-950 dark:text-red-300"
            aria-label={`Archive ${day.title}`}
          >
            Archive
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {activities.length === 0 ? (
          <div className="rounded-lg border-2 border-dashed border-slate-200 p-6 text-center text-sm text-slate-400 dark:border-slate-700">
            No activities yet.
            <br />
            Add an activity or drag one here.
          </div>
        ) : activities.length > 30 ? (
          <Virtuoso
            style={{ height: 500 }}
            data={activities}
            itemContent={(index) => renderActivity(activities[index])}
          />
        ) : (
          activities.map((activity) => renderActivity(activity))
        )}
      </div>

      <button
        type="button"
        onClick={() => onAddActivity(day.id)}
        className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        + Add Activity
      </button>
    </section>
  )
}

export default memo(DayColumn)