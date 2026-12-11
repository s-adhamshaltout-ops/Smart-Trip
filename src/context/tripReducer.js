export const TRIP_ACTIONS = {
  HYDRATE_TRIP: 'HYDRATE_TRIP',
  RESTORE_TRIP: 'RESTORE_TRIP',
  UPDATE_TRIP: 'UPDATE_TRIP',
  UPDATE_BUDGET: 'UPDATE_BUDGET',
  SET_CONNECTION_STATUS: 'SET_CONNECTION_STATUS',

  ADD_DAY: 'ADD_DAY',
  UPDATE_DAY: 'UPDATE_DAY',
  ARCHIVE_DAY: 'ARCHIVE_DAY',

  ADD_ACTIVITY: 'ADD_ACTIVITY',
  UPDATE_ACTIVITY: 'UPDATE_ACTIVITY',
  DELETE_ACTIVITY: 'DELETE_ACTIVITY',
  MOVE_ACTIVITY: 'MOVE_ACTIVITY',
  REORDER_ACTIVITY: 'REORDER_ACTIVITY',

  SYNC_SUCCESS: 'SYNC_SUCCESS',
  SYNC_FAILURE: 'SYNC_FAILURE',
  SET_CONFLICTS: 'SET_CONFLICTS',
  RESOLVE_CONFLICT: 'RESOLVE_CONFLICT',
}

const createId = () => crypto.randomUUID()

const createMetadata = () => ({
  version: 1,
  lastModifiedAt: new Date().toISOString(),
})

const updateMetadata = (item) => ({
  ...item,
  version: (item.version || 0) + 1,
  lastModifiedAt: new Date().toISOString(),
})

const updateDay = (days, dayId, callback) =>
  days.map((day) =>
    day.id === dayId ? callback(day) : day,
  )

const queueMutation = (state, type, payload, trip) => ({
  ...state,
  trip,
  pendingMutations: [
    ...state.pendingMutations,
    {
      id: createId(),
      type,
      payload,
      previousTrip: state.trip,
      createdAt: new Date().toISOString(),
    },
  ],
})

export const createInitialTripState = () => ({
  trip: {
    id: createId(),
    name: 'My Smart Trip',
    destination: '',
    startDate: '',
    endDate: '',
    budget: 5000,
    currency: 'EGP',
    days: [
      {
        id: createId(),
        title: 'Unscheduled Ideas',
        activities: [],
        archived: false,
        ...createMetadata(),
      },
      {
        id: createId(),
        title: 'Day 1: Arrival',
        activities: [],
        archived: false,
        ...createMetadata(),
      },
    ],
  },

  isLoading: true,
  isOffline: !navigator.onLine,
  pendingMutations: [],
  conflicts: [],
})

export function tripReducer(state, action) {
  switch (action.type) {
    case TRIP_ACTIONS.HYDRATE_TRIP:
      return {
        ...state,
        trip: action.payload?.trip || action.payload || state.trip,
        pendingMutations: action.payload?.pendingMutations || [],
        conflicts: action.payload?.conflicts || [],
        isLoading: false,
      }

    case TRIP_ACTIONS.RESTORE_TRIP:
      return {
        ...state,
        trip: action.payload,
      }

    case TRIP_ACTIONS.SET_CONNECTION_STATUS:
      return {
        ...state,
        isOffline: action.payload,
      }

    case TRIP_ACTIONS.SYNC_SUCCESS: {
      const syncedIds = action.payload

      return {
        ...state,
        pendingMutations: state.pendingMutations.filter(
          (mutation) => !syncedIds.includes(mutation.id),
        ),
      }
    }

    case TRIP_ACTIONS.SYNC_FAILURE: {
      const failedMutations = action.payload

      const failedIds = failedMutations.map(
        (mutation) => mutation.id,
      )

      const firstFailedMutation = state.pendingMutations.find(
        (mutation) => failedIds.includes(mutation.id),
      )

      const remainingMutations = state.pendingMutations.filter(
        (mutation) => !failedIds.includes(mutation.id),
      )

      let rolledBackTrip =
        firstFailedMutation?.previousTrip || state.trip

      remainingMutations.forEach((mutation) => {
        const replayedState = tripReducer(
          {
            ...state,
            trip: rolledBackTrip,
            pendingMutations: [],
          },
          {
            type: mutation.type,
            payload: mutation.payload,
          },
        )

        rolledBackTrip = replayedState.trip
      })

      return {
        ...state,
        trip: rolledBackTrip,
        pendingMutations: remainingMutations,
      }
    }

    case TRIP_ACTIONS.SET_CONFLICTS: {
      const newConflicts = action.payload.mutations

      const conflictIds = newConflicts.map(
        (mutation) => mutation.id,
      )

      return {
        ...state,

        pendingMutations: state.pendingMutations.filter(
          (mutation) => !conflictIds.includes(mutation.id),
        ),

        conflicts: [
          ...state.conflicts,
          ...newConflicts.map((mutation) => ({
            ...mutation,
            message: action.payload.message,
            serverTrip: action.payload.serverTrip || null,
            createdAt: new Date().toISOString(),
          })),
        ],
      }
    }

    case TRIP_ACTIONS.RESOLVE_CONFLICT: {
      const { conflictId, resolution } = action.payload

      const conflict = state.conflicts.find(
        (item) => item.id === conflictId,
      )

      if (!conflict) return state

      const remainingConflicts = state.conflicts.filter(
        (item) => item.id !== conflictId,
      )

      if (resolution === 'keep-local') {
        return {
          ...state,

          pendingMutations: [
            ...state.pendingMutations,
            {
              ...conflict,
              id: createId(),
              previousTrip: state.trip,
              createdAt: new Date().toISOString(),
            },
          ],

          conflicts: remainingConflicts,
        }
      }

      if (resolution === 'use-server') {
        if (!conflict.serverTrip) {
          return state
        }

        const operations = [
          ...remainingConflicts,
          ...state.pendingMutations,
        ].sort(
          (a, b) =>
            new Date(a.createdAt).getTime() -
            new Date(b.createdAt).getTime(),
        )

        let rebuiltTrip = conflict.serverTrip

        const updatedPendingMutations = []

        operations.forEach((mutation) => {
          const previousTrip = rebuiltTrip

          const replayedState = tripReducer(
            {
              ...state,
              trip: rebuiltTrip,
              pendingMutations: [],
            },
            {
              type: mutation.type,
              payload: mutation.payload,
            },
          )

          rebuiltTrip = replayedState.trip

          const isPending = state.pendingMutations.some(
            (item) => item.id === mutation.id,
          )

          if (isPending) {
            updatedPendingMutations.push({
              ...mutation,
              previousTrip,
            })
          }
        })

        return {
          ...state,
          trip: rebuiltTrip,
          pendingMutations: updatedPendingMutations,
          conflicts: remainingConflicts,
        }
      }

      return state
    }

    case TRIP_ACTIONS.UPDATE_TRIP: {
      const trip = {
        ...state.trip,
        ...action.payload,
      }

      return queueMutation(state, action.type, action.payload, trip)
    }

    case TRIP_ACTIONS.UPDATE_BUDGET: {
      const trip = {
        ...state.trip,
        budget: action.payload,
      }

      return queueMutation(state, action.type, action.payload, trip)
    }

    case TRIP_ACTIONS.ADD_DAY: {
      const trip = {
        ...state.trip,
        days: [...state.trip.days, action.payload],
      }

      return queueMutation(state, action.type, action.payload, trip)
    }

    case TRIP_ACTIONS.UPDATE_DAY: {
      const trip = {
        ...state.trip,
        days: updateDay(
          state.trip.days,
          action.payload.id,
          (day) =>
            updateMetadata({
              ...day,
              ...action.payload,
            }),
        ),
      }

      return queueMutation(state, action.type, action.payload, trip)
    }

    case TRIP_ACTIONS.ARCHIVE_DAY: {
      const trip = {
        ...state.trip,
        days: updateDay(
          state.trip.days,
          action.payload,
          (day) =>
            updateMetadata({
              ...day,
              archived: true,
            }),
        ),
      }

      return queueMutation(state, action.type, action.payload, trip)
    }

    case TRIP_ACTIONS.ADD_ACTIVITY: {
      const { dayId, activity } = action.payload

      const trip = {
        ...state.trip,
        days: updateDay(state.trip.days, dayId, (day) =>
          updateMetadata({
            ...day,
            activities: [...day.activities, activity],
          }),
        ),
      }

      return queueMutation(state, action.type, action.payload, trip)
    }

    case TRIP_ACTIONS.UPDATE_ACTIVITY: {
      const { id, updates } = action.payload

      const trip = {
        ...state.trip,
        days: state.trip.days.map((day) => {
          const exists = day.activities.some(
            (activity) => activity.id === id,
          )

          if (!exists) return day

          return updateMetadata({
            ...day,
            activities: day.activities.map((activity) =>
              activity.id === id
                ? updateMetadata({
                    ...activity,
                    ...updates,
                  })
                : activity,
            ),
          })
        }),
      }

      return queueMutation(state, action.type, action.payload, trip)
    }

    case TRIP_ACTIONS.DELETE_ACTIVITY: {
      const trip = {
        ...state.trip,
        days: state.trip.days.map((day) => {
          const activities = day.activities.filter(
            (activity) => activity.id !== action.payload,
          )

          return activities.length === day.activities.length
            ? day
            : updateMetadata({ ...day, activities })
        }),
      }

      return queueMutation(state, action.type, action.payload, trip)
    }

    case TRIP_ACTIONS.MOVE_ACTIVITY: {
      const {
        activityId,
        sourceDayId,
        targetDayId,
        targetIndex,
      } = action.payload

      const sourceDay = state.trip.days.find(
        (day) => day.id === sourceDayId,
      )

      const targetDay = state.trip.days.find(
        (day) => day.id === targetDayId,
      )

      if (!sourceDay || !targetDay) return state

      const sourceIndex = sourceDay.activities.findIndex(
        (item) => item.id === activityId,
      )

      if (sourceIndex === -1) return state

      const activity = sourceDay.activities[sourceIndex]

      const days = state.trip.days.map((day) => {
        if (
          sourceDayId === targetDayId &&
          day.id === sourceDayId
        ) {
          const activities = [...day.activities]

          activities.splice(sourceIndex, 1)

          let index = targetIndex ?? activities.length

          if (sourceIndex < index) {
            index -= 1
          }

          index = Math.max(
            0,
            Math.min(index, activities.length),
          )

          activities.splice(index, 0, activity)

          return updateMetadata({ ...day, activities })
        }

        if (day.id === sourceDayId) {
          return updateMetadata({
            ...day,
            activities: day.activities.filter(
              (item) => item.id !== activityId,
            ),
          })
        }

        if (day.id === targetDayId) {
          const activities = [...day.activities]

          const index = Math.max(
            0,
            Math.min(
              targetIndex ?? activities.length,
              activities.length,
            ),
          )

          activities.splice(index, 0, activity)

          return updateMetadata({ ...day, activities })
        }

        return day
      })

      const trip = {
        ...state.trip,
        days,
      }

      return queueMutation(state, action.type, action.payload, trip)
    }

    case TRIP_ACTIONS.REORDER_ACTIVITY: {
      const { dayId, fromIndex, toIndex } = action.payload

      const trip = {
        ...state.trip,
        days: updateDay(state.trip.days, dayId, (day) => {
          const activities = [...day.activities]

          if (
            fromIndex < 0 ||
            fromIndex >= activities.length ||
            toIndex < 0 ||
            toIndex >= activities.length
          ) {
            return day
          }

          const [moved] = activities.splice(fromIndex, 1)

          activities.splice(toIndex, 0, moved)

          return updateMetadata({
            ...day,
            activities,
          })
        }),
      }

      return queueMutation(state, action.type, action.payload, trip)
    }

    default:
      return state
  }
}