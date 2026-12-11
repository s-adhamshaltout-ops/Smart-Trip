export function calculateDayDuration(activities = []) {
  return activities.reduce(
    (total, activity) => total + (Number(activity.duration) || 0),
    0,
  )
}

export function calculateDayCost(activities = []) {
  return activities.reduce(
    (total, activity) => total + (Number(activity.cost) || 0),
    0,
  )
}

export function calculateTripCost(days = []) {
  return days.reduce(
    (total, day) => total + calculateDayCost(day.activities || []),
    0,
  )
}

export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours === 0) return `${remainingMinutes} min`
  if (remainingMinutes === 0) return `${hours} hr`

  return `${hours} hr ${remainingMinutes} min`
}

export function isOverpacked(activities = []) {
  return calculateDayDuration(activities) > 720
}

export function filterActivities(activities = [], search = '', tag = '') {
  return activities.filter((activity) => {
    const matchesSearch =
      !search ||
      activity.title.toLowerCase().includes(search.toLowerCase()) ||
      activity.notes?.toLowerCase().includes(search.toLowerCase())

    const matchesTag =
      !tag || activity.tags?.some((item) => item === tag)

    return matchesSearch && matchesTag
  })
}