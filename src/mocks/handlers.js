import { http, HttpResponse } from 'msw'

let tripData = {
  id: 'default-trip',
  name: 'My Smart Trip',
  destination: '',
  startDate: '',
  endDate: '',
  budget: 5000,
  currency: 'EGP',
  days: [
    {
      id: 'day-1',
      title: 'Unscheduled Ideas',
      activities: [],
      archived: false,
      version: 1,
      lastModifiedAt: new Date().toISOString(),
    },
    {
      id: 'day-2',
      title: 'Day 1: Arrival',
      activities: [],
      archived: false,
      version: 1,
      lastModifiedAt: new Date().toISOString(),
    },
  ],
}

const cloneTrip = (trip) => JSON.parse(JSON.stringify(trip))

const isIncomingNewer = (incomingDate, existingDate) => {
  if (!existingDate) return true

  return (
    new Date(incomingDate).getTime() >=
    new Date(existingDate).getTime()
  )
}

const updateMetadata = (item, timestamp) => ({
  ...item,
  version: (item.version || 0) + 1,
  lastModifiedAt: timestamp,
})

function applyMutation(mutation) {
  const { type, payload } = mutation

  const timestamp =
    mutation.createdAt || new Date().toISOString()

  switch (type) {
    case 'UPDATE_TRIP':
      tripData = {
        ...tripData,
        ...payload,
      }
      break

    case 'UPDATE_BUDGET':
      tripData = {
        ...tripData,
        budget: payload,
      }
      break

    case 'ADD_DAY': {
      const existingDay = tripData.days.find(
        (day) => day.id === payload.id,
      )

      if (!existingDay) {
        tripData = {
          ...tripData,
          days: [...tripData.days, payload],
        }
      }
      break
    }

    case 'UPDATE_DAY':
      tripData = {
        ...tripData,
        days: tripData.days.map((day) => {
          if (day.id !== payload.id) return day

          if (
            !isIncomingNewer(
              timestamp,
              day.lastModifiedAt,
            )
          ) {
            return day
          }

          return updateMetadata(
            { ...day, ...payload },
            timestamp,
          )
        }),
      }
      break

    case 'ARCHIVE_DAY':
      tripData = {
        ...tripData,
        days: tripData.days.map((day) => {
          if (day.id !== payload) return day

          if (
            !isIncomingNewer(
              timestamp,
              day.lastModifiedAt,
            )
          ) {
            return day
          }

          return updateMetadata(
            { ...day, archived: true },
            timestamp,
          )
        }),
      }
      break

    case 'ADD_ACTIVITY': {
      const { dayId, activity } = payload

      tripData = {
        ...tripData,
        days: tripData.days.map((day) => {
          if (day.id !== dayId) return day

          const alreadyExists = day.activities.some(
            (item) => item.id === activity.id,
          )

          if (alreadyExists) return day

          return updateMetadata(
            {
              ...day,
              activities: [...day.activities, activity],
            },
            timestamp,
          )
        }),
      }
      break
    }

    case 'UPDATE_ACTIVITY': {
      const { id, updates } = payload

      tripData = {
        ...tripData,
        days: tripData.days.map((day) => {
          const activity = day.activities.find(
            (item) => item.id === id,
          )

          if (!activity) return day

          if (
            !isIncomingNewer(
              timestamp,
              activity.lastModifiedAt,
            )
          ) {
            return day
          }

          return updateMetadata(
            {
              ...day,
              activities: day.activities.map((item) =>
                item.id === id
                  ? updateMetadata(
                      { ...item, ...updates },
                      timestamp,
                    )
                  : item,
              ),
            },
            timestamp,
          )
        }),
      }
      break
    }

    case 'DELETE_ACTIVITY':
      tripData = {
        ...tripData,
        days: tripData.days.map((day) => {
          const activity = day.activities.find(
            (item) => item.id === payload,
          )

          if (!activity) return day

          if (
            !isIncomingNewer(
              timestamp,
              activity.lastModifiedAt,
            )
          ) {
            return day
          }

          return updateMetadata(
            {
              ...day,
              activities: day.activities.filter(
                (item) => item.id !== payload,
              ),
            },
            timestamp,
          )
        }),
      }
      break

    case 'MOVE_ACTIVITY': {
      const {
        activityId,
        sourceDayId,
        targetDayId,
        targetIndex,
      } = payload

      const sourceDay = tripData.days.find(
        (day) => day.id === sourceDayId,
      )

      const targetDay = tripData.days.find(
        (day) => day.id === targetDayId,
      )

      if (!sourceDay || !targetDay) break

      const activity = sourceDay.activities.find(
        (item) => item.id === activityId,
      )

      if (!activity) break

      if (
        !isIncomingNewer(
          timestamp,
          activity.lastModifiedAt,
        )
      ) {
        break
      }

      tripData = {
        ...tripData,
        days: tripData.days.map((day) => {
          if (
            sourceDayId === targetDayId &&
            day.id === sourceDayId
          ) {
            const activities = day.activities.filter(
              (item) => item.id !== activityId,
            )

            const index = Math.max(
              0,
              Math.min(
                targetIndex ?? activities.length,
                activities.length,
              ),
            )

            activities.splice(index, 0, activity)

            return updateMetadata(
              { ...day, activities },
              timestamp,
            )
          }

          if (day.id === sourceDayId) {
            return updateMetadata(
              {
                ...day,
                activities: day.activities.filter(
                  (item) => item.id !== activityId,
                ),
              },
              timestamp,
            )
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

            activities.splice(index, 0, {
              ...activity,
              ...updateMetadata(activity, timestamp),
            })

            return updateMetadata(
              { ...day, activities },
              timestamp,
            )
          }

          return day
        }),
      }
      break
    }

    case 'REORDER_ACTIVITY': {
      const { dayId, fromIndex, toIndex } = payload

      tripData = {
        ...tripData,
        days: tripData.days.map((day) => {
          if (day.id !== dayId) return day

          if (
            !isIncomingNewer(
              timestamp,
              day.lastModifiedAt,
            )
          ) {
            return day
          }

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

          return updateMetadata(
            { ...day, activities },
            timestamp,
          )
        }),
      }
      break
    }

    default:
      console.warn('Unknown mutation type:', type)
  }
}

export const handlers = [
  http.get('/api/trip', () => {
    return HttpResponse.json(tripData)
  }),

  http.post('/api/trip/mutations', async ({ request }) => {
    const mutation = await request.json()

    applyMutation(mutation)

    return HttpResponse.json({
      success: true,
      mutation,
    })
  }),

  http.post('/api/trip/sync', async ({ request }) => {
    const { mutations = [] } = await request.json()

    const testStatus = localStorage.getItem(
      'smart-trip-sync-error',
    )

    if (testStatus === '500' || testStatus === '409') {
      localStorage.removeItem('smart-trip-sync-error')

      if (testStatus === '500') {
        return HttpResponse.json(
          { message: 'Internal Server Error' },
          { status: 500 },
        )
      }

      return HttpResponse.json(
        {
          message: 'Synchronization Conflict',
          serverTrip: cloneTrip(tripData),
        },
        { status: 409 },
      )
    }

    mutations.forEach(applyMutation)

    return HttpResponse.json({
      success: true,
      syncedCount: mutations.length,
      trip: cloneTrip(tripData),
    })
  }),
]