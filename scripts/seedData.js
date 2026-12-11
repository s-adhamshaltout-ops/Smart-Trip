const STORAGE_KEY = 'smart-trip-planner-data'
const TARGET_COUNT = 510

const activityNames = [
  'Visit Museum',
  'Explore Local Market',
  'City Walking Tour',
  'Beach Visit',
  'Shopping District',
  'Restaurant Reservation',
  'Historical Site',
  'Park Visit',
  'Boat Trip',
  'Local Experience',
]

const notesList = [
  'Explore the location and enjoy the experience.',
  'Discover local culture and attractions.',
  'Enjoy the surroundings and take photos.',
  'Spend some time exploring the area.',
  'Experience local food and activities.',
]

const categories = [
  'Food',
  'Transit',
  'Sightseeing',
  'Hotel',
  'Shopping',
]

function createActivity(index) {
  return {
    id: crypto.randomUUID(),
    title: `${activityNames[index % activityNames.length]} ${index + 1}`,
    notes: notesList[index % notesList.length],
    duration: 30 + (index % 5) * 15,
    cost: 50 + (index % 6) * 25,
    tags: [categories[index % categories.length]],
    version: 1,
    lastModifiedAt: new Date().toISOString(),
  }
}

export function seedData() {
  const savedData = localStorage.getItem(STORAGE_KEY)

  if (!savedData) {
    throw new Error('No saved trip data found.')
  }

  const parsedData = JSON.parse(savedData)
  const trip = parsedData.trip || parsedData

  if (!Array.isArray(trip.days)) {
    throw new Error('Invalid trip data.')
  }

  const activeDays = trip.days.filter((day) => !day.archived)

  if (activeDays.length === 0) {
    throw new Error('No active days found.')
  }

  const currentCount = activeDays.reduce(
    (total, day) => total + (day.activities?.length || 0),
    0,
  )

  const activitiesToAdd = Math.max(
    0,
    TARGET_COUNT - currentCount,
  )

  if (activitiesToAdd === 0) {
    console.log(`Already have ${currentCount} activities.`)
    return 0
  }

  let activityIndex = currentCount
  let addedCount = 0
  let activeDayIndex = 0

  const updatedDays = trip.days.map((day) => {
    if (day.archived) return day

    const remainingDays = activeDays.length - activeDayIndex
    activeDayIndex += 1

    const remainingActivities = activitiesToAdd - addedCount

    const countForDay = Math.ceil(
      remainingActivities / remainingDays,
    )

    const newActivities = Array.from(
      { length: countForDay },
      () => {
        const activity = createActivity(activityIndex++)
        addedCount += 1
        return activity
      },
    )

    return {
      ...day,
      activities: [...(day.activities || []), ...newActivities],
      version: (day.version || 1) + 1,
      lastModifiedAt: new Date().toISOString(),
    }
  })

  const updatedData = {
    ...parsedData,
    trip: {
      ...trip,
      days: updatedDays,
    },
    pendingMutations: [],
    conflicts: [],
  }

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedData),
  )

  console.log(`Added ${addedCount} activities.`)
  console.log(`Previous count: ${currentCount}`)
  console.log(`New count: ${currentCount + addedCount}`)

  return addedCount
}