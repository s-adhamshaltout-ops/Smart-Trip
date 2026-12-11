const STORAGE_KEY = 'smart-trip-planner-data'

export const storage = {
  saveTrip(trip, pendingMutations = [], conflicts = []) {
    try {
      const data = {
        trip,
        pendingMutations,
        conflicts,
      }

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(data),
      )

      return true
    } catch (error) {
      console.error('Failed to save trip:', error)
      return false
    }
  },

  loadTrip() {
    try {
      const savedData = localStorage.getItem(STORAGE_KEY)

      if (!savedData) return null

      const parsedData = JSON.parse(savedData)

      if (parsedData.days) {
        return {
          trip: parsedData,
          pendingMutations: [],
          conflicts: [],
        }
      }

      return parsedData
    } catch (error) {
      console.error('Failed to load trip:', error)
      return null
    }
  },

  clearTrip() {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch (error) {
      console.error('Failed to clear trip:', error)
    }
  },
}