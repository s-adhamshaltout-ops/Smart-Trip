import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import { useTrip } from '../context/useTrip'
import { TRIP_ACTIONS } from '../context/tripReducer'

import ConfirmDialog from './ConfirmDialog'
import DayColumn from './DayColumn'

const ActivityDetailModal = lazy(
  () => import('./ActivityDetailModal'),
)

const ConflictModal = lazy(
  () => import('./ConflictModal'),
)

function ItineraryBoard({
  search = '',
  selectedTag = 'All',
  currency = 'EGP',
  onSearchChange,
  onSelectedTagChange,
}) {
  const { state, dispatch } = useTrip()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedActivity, setSelectedActivity] = useState(null)
  const [selectedDayId, setSelectedDayId] = useState(null)
  const [confirmAction, setConfirmAction] = useState(null)
  const [editingDayId, setEditingDayId] = useState(null)
  const [draggedActivity, setDraggedActivity] = useState(null)
  const [dragOverDay, setDragOverDay] = useState(null)

  const skipUrlSync = useRef(false)

  const days = useMemo(
    () => state.trip.days.filter((day) => !day.archived),
    [state.trip.days],
  )

  const filteredDays = useMemo(() => {
    return days.map((day) => {
      const activities = day.activities
        .map((activity, originalIndex) => ({
          ...activity,
          originalIndex,
        }))
        .filter(({ title, tags }) => {
          const matchesSearch = (title || '')
            .toLowerCase()
            .includes(search.toLowerCase())

          const matchesTag =
            selectedTag === 'All' ||
            (tags || []).includes(selectedTag)

          return matchesSearch && matchesTag
        })

      const totalCost = day.activities.reduce(
        (total, activity) =>
          total + Number(activity.cost || 0),
        0,
      )

      const totalDuration = day.activities.reduce(
        (total, activity) =>
          total + Number(activity.duration || 0),
        0,
      )

      return {
        ...day,
        filteredActivities: activities,
        totalCost,
        totalDuration,
      }
    })
  }, [days, search, selectedTag])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)

    const urlSearch = params.get('q')
    const urlTag = params.get('tag')

    skipUrlSync.current = true

    if (urlSearch !== null && onSearchChange) {
      onSearchChange(urlSearch)
    }

    if (urlTag !== null && onSelectedTagChange) {
      onSelectedTagChange(urlTag)
    }
  }, [onSearchChange, onSelectedTagChange])

  useEffect(() => {
    if (skipUrlSync.current) {
      skipUrlSync.current = false
      return
    }

    const params = new URLSearchParams(window.location.search)

    if (search) {
      params.set('q', search)
    } else {
      params.delete('q')
    }

    if (selectedTag !== 'All') {
      params.set('tag', selectedTag)
    } else {
      params.delete('tag')
    }

    const query = params.toString()

    const newUrl = query
      ? `${window.location.pathname}?${query}`
      : window.location.pathname

    window.history.replaceState({}, '', newUrl)
  }, [search, selectedTag])

  const openAddModal = useCallback((dayId) => {
    setSelectedDayId(dayId)
    setSelectedActivity(null)
    setIsModalOpen(true)
  }, [])

  const openEditModal = useCallback((activity, dayId) => {
    setSelectedDayId(dayId)
    setSelectedActivity(activity)
    setIsModalOpen(true)
  }, [])

  const closeModal = useCallback(() => {
    setIsModalOpen(false)
    setSelectedActivity(null)
    setSelectedDayId(null)
  }, [])

  const clearFilters = useCallback(() => {
    onSearchChange?.('')
    onSelectedTagChange?.('All')
  }, [onSearchChange, onSelectedTagChange])

  useEffect(() => {
    const handleKeyboard = (event) => {
      const target = event.target

      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target.isContentEditable

      if (isTyping) return

      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'n'
      ) {
        event.preventDefault()

        if (isModalOpen) return

        const targetDay =
          days.find(
            (day) => day.title === 'Unscheduled Ideas',
          ) || days[0]

        if (targetDay) {
          openAddModal(targetDay.id)
        }
      }
    }

    window.addEventListener('keydown', handleKeyboard)

    return () => {
      window.removeEventListener('keydown', handleKeyboard)
    }
  }, [days, isModalOpen, openAddModal])

  const addDay = useCallback(() => {
    const title = prompt('Enter day name:')

    if (!title?.trim()) return

    dispatch({
      type: TRIP_ACTIONS.ADD_DAY,
      payload: {
        id: crypto.randomUUID(),
        title: title.trim(),
        activities: [],
        archived: false,
        version: 1,
        lastModifiedAt: new Date().toISOString(),
      },
    })
  }, [dispatch])

  const renameDay = useCallback(
    (dayId, title) => {
      dispatch({
        type: TRIP_ACTIONS.UPDATE_DAY,
        payload: {
          id: dayId,
          title,
        },
      })

      setEditingDayId(null)
    },
    [dispatch],
  )

  const cancelRename = useCallback(() => {
    setEditingDayId(null)
  }, [])

  const requestArchive = useCallback((dayId) => {
    setConfirmAction({
      type: 'archive',
      id: dayId,
    })
  }, [])

  const archiveDay = useCallback(
    (dayId) => {
      dispatch({
        type: TRIP_ACTIONS.ARCHIVE_DAY,
        payload: dayId,
      })

      setConfirmAction(null)
    },
    [dispatch],
  )

  const saveActivity = useCallback(
    (form) => {
      if (selectedActivity) {
        dispatch({
          type: TRIP_ACTIONS.UPDATE_ACTIVITY,
          payload: {
            id: selectedActivity.id,
            updates: form,
          },
        })
      } else {
        dispatch({
          type: TRIP_ACTIONS.ADD_ACTIVITY,
          payload: {
            dayId: selectedDayId,
            activity: {
              id: crypto.randomUUID(),
              ...form,
              version: 1,
              lastModifiedAt: new Date().toISOString(),
            },
          },
        })
      }

      closeModal()
    },
    [dispatch, selectedActivity, selectedDayId, closeModal],
  )

  const requestDelete = useCallback((id) => {
    setConfirmAction({
      type: 'delete',
      id,
    })
  }, [])

  const handleConfirm = useCallback(() => {
    if (!confirmAction) return

    if (confirmAction.type === 'delete') {
      dispatch({
        type: TRIP_ACTIONS.DELETE_ACTIVITY,
        payload: confirmAction.id,
      })
    }

    if (confirmAction.type === 'archive') {
      archiveDay(confirmAction.id)
      return
    }

    setConfirmAction(null)
  }, [confirmAction, dispatch, archiveDay])

  const cancelConfirm = useCallback(() => {
    setConfirmAction(null)
  }, [])

  const handleMoveActivity = useCallback(
    (activityId, sourceDayId, targetDayId, targetIndex) => {
      dispatch({
        type: TRIP_ACTIONS.MOVE_ACTIVITY,
        payload: {
          activityId,
          sourceDayId,
          targetDayId,
          targetIndex,
        },
      })
    },
    [dispatch],
  )

  const handleDragStart = useCallback(
    (event, activity, dayId) => {
      const dragData = {
        activityId: activity.id,
        sourceDayId: dayId,
      }

      setDraggedActivity(dragData)

      event.dataTransfer.effectAllowed = 'move'

      event.dataTransfer.setData(
        'application/json',
        JSON.stringify(dragData),
      )
    },
    [],
  )

  const handleDragOver = useCallback((event, dayId) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setDragOverDay(dayId)
  }, [])

  const handleDragLeave = useCallback((event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setDragOverDay(null)
    }
  }, [])

  const handleDrop = useCallback(
    (event, targetDayId, targetIndex) => {
      event.preventDefault()

      const data = event.dataTransfer.getData('application/json')

      if (!data) return

      try {
        const { activityId, sourceDayId } = JSON.parse(data)

        dispatch({
          type: TRIP_ACTIONS.MOVE_ACTIVITY,
          payload: {
            activityId,
            sourceDayId,
            targetDayId,
            targetIndex,
          },
        })
      } catch {
        console.error('Invalid drag and drop data')
      }

      setDraggedActivity(null)
      setDragOverDay(null)
    },
    [dispatch],
  )

  const handleDragEnd = useCallback(() => {
    setDraggedActivity(null)
    setDragOverDay(null)
  }, [])

  const handleActivityDrop = useCallback(
    (event, targetDayId, targetIndex) => {
      const targetDay = days.find(
        (day) => day.id === targetDayId,
      )

      const finalTargetIndex =
        typeof targetIndex === 'number'
          ? targetIndex
          : targetDay?.activities.length || 0

      handleDrop(event, targetDayId, finalTargetIndex)
    },
    [days, handleDrop],
  )

  return (
    <section>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-bold dark:text-white">
          Your Itinerary
        </h2>

        <button
          type="button"
          onClick={addDay}
          className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          + Add Day
        </button>
      </div>

      {filteredDays.length === 0 ? (
        <div className="rounded-xl bg-white p-8 text-center text-slate-500 dark:bg-slate-900">
          <p>No days available. Add your first day!</p>
        </div>
      ) : filteredDays.every(
          (day) => day.filteredActivities.length === 0,
        ) && (search || selectedTag !== 'All') ? (
        <div className="rounded-xl bg-white p-8 text-center shadow-sm dark:bg-slate-900">
          <p className="text-slate-600 dark:text-slate-300">
            No activities match your filters.
          </p>

          <p className="mt-2 text-sm text-slate-400">
            Try changing your search or selected tag.
          </p>

          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-lg bg-blue-600 px-5 py-2 font-medium text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredDays.map((day) => (
            <DayColumn
              key={day.id}
              day={day}
              activities={day.filteredActivities}
              totalCost={day.totalCost}
              totalDuration={day.totalDuration}
              currency={currency}
              isDragOver={dragOverDay === day.id}
              isDragging={draggedActivity?.activityId}
              isEditing={editingDayId === day.id}
              onRename={renameDay}
              onStartRename={setEditingDayId}
              onCancelRename={cancelRename}
              onArchive={requestArchive}
              onAddActivity={openAddModal}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onActivityDragStart={handleDragStart}
              onActivityDragEnd={handleDragEnd}
              onActivityDrop={handleActivityDrop}
              onEditActivity={openEditModal}
              onDeleteActivity={requestDelete}
              availableDays={days}
              onMoveActivity={handleMoveActivity}
            />
          ))}
        </div>
      )}

      {/* Lazy-loaded Activity Detail Modal */}
      <Suspense
        fallback={
          isModalOpen ? (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
              role="status"
              aria-live="polite"
            >
              <div className="rounded-lg bg-white p-5 text-slate-700 shadow-lg dark:bg-slate-900 dark:text-white">
                Loading activity details...
              </div>
            </div>
          ) : null
        }
      >
        <ActivityDetailModal
          isOpen={isModalOpen}
          activity={selectedActivity}
          onClose={closeModal}
          onSave={saveActivity}
        />
      </Suspense>

      {/* Lazy-loaded Conflict Modal */}
      {state.conflicts?.length > 0 && (
        <Suspense
          fallback={
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
              role="status"
              aria-live="polite"
            >
              <div className="rounded-lg bg-white p-5 text-slate-700 shadow-lg dark:bg-slate-900 dark:text-white">
                Loading conflict details...
              </div>
            </div>
          }
        >
          <ConflictModal />
        </Suspense>
      )}

      <ConfirmDialog
        isOpen={confirmAction !== null}
        title={
          confirmAction?.type === 'archive'
            ? 'Archive Day'
            : 'Delete Activity'
        }
        message={
          confirmAction?.type === 'archive'
            ? 'Are you sure you want to archive this day?'
            : 'Are you sure you want to delete this activity?'
        }
        onConfirm={handleConfirm}
        onCancel={cancelConfirm}
      />
    </section>
  )
}

export default ItineraryBoard