export function validateActivity(activity) {
  const errors = {}

  if (!activity.title || !activity.title.trim()) {
    errors.title = 'Activity title is required.'
  }

  if (
    activity.duration === '' ||
    activity.duration === null ||
    activity.duration === undefined ||
    !Number.isFinite(Number(activity.duration)) ||
    Number(activity.duration) <= 0
  ) {
    errors.duration = 'Duration must be a positive number.'
  }

  if (
    activity.cost === '' ||
    activity.cost === null ||
    activity.cost === undefined ||
    !Number.isFinite(Number(activity.cost)) ||
    Number(activity.cost) < 0
  ) {
    errors.cost = 'Cost must be zero or a positive number.'
  }

  if (
    activity.notes !== undefined &&
    typeof activity.notes !== 'string'
  ) {
    errors.notes = 'Notes must be text.'
  }

  if (
    activity.tags !== undefined &&
    !Array.isArray(activity.tags)
  ) {
    errors.tags = 'Tags must be an array.'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

export function validateDayName(name) {
  return typeof name === 'string' && name.trim().length > 0
}

export function validateBudget(budget) {
  return (
    Number.isFinite(Number(budget)) &&
    Number(budget) >= 0 &&
    budget !== ''
  )
}