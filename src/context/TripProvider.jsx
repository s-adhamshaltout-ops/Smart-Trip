import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react'

import { TripContext } from './tripContext'

import {
  createInitialTripState,
  tripReducer,
  TRIP_ACTIONS,
} from './tripReducer'

import { storage } from '../services/storage'
import { api } from '../services/api'
import Toast from '../components/Toast'

export function TripProvider({ children }) {
  const [state, rawDispatch] = useReducer(
    tripReducer,
    undefined,
    createInitialTripState,
  )

  const [loadError, setLoadError] = useState(null)
  const [isRetrying, setIsRetrying] = useState(false)
  const [toast, setToast] = useState(null)

  const stateRef = useRef(state)
  const past = useRef([])
  const future = useRef([])
  const syncInProgress = useRef(false)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  const closeToast = useCallback(() => {
    setToast(null)
  }, [])

  const dispatch = useCallback((action) => {
    const currentState = stateRef.current

    if (action.type === 'UNDO') {
      if (past.current.length === 0) return

      const previous = past.current.pop()

      future.current.push(currentState.trip)

      rawDispatch({
        type: TRIP_ACTIONS.RESTORE_TRIP,
        payload: previous,
      })

      return
    }

    if (action.type === 'REDO') {
      if (future.current.length === 0) return

      const next = future.current.pop()

      past.current.push(currentState.trip)

      rawDispatch({
        type: TRIP_ACTIONS.RESTORE_TRIP,
        payload: next,
      })

      return
    }

    const systemActions = [
      TRIP_ACTIONS.HYDRATE_TRIP,
      TRIP_ACTIONS.SET_CONNECTION_STATUS,
      TRIP_ACTIONS.RESTORE_TRIP,
      TRIP_ACTIONS.SYNC_SUCCESS,
      TRIP_ACTIONS.SYNC_FAILURE,
      TRIP_ACTIONS.SET_CONFLICTS,
      TRIP_ACTIONS.RESOLVE_CONFLICT,
    ]

    if (!systemActions.includes(action.type)) {
      past.current.push(currentState.trip)

      if (past.current.length > 50) {
        past.current.shift()
      }

      future.current = []
    }

    rawDispatch(action)
  }, [])

  const syncPendingMutations = useCallback(async () => {
    const currentState = stateRef.current

    if (
      currentState.isLoading ||
      !navigator.onLine ||
      syncInProgress.current ||
      currentState.pendingMutations.length === 0
    ) {
      return
    }

    syncInProgress.current = true

    const mutations = [...currentState.pendingMutations]

    try {
      const response = await api.syncMutations(mutations)

      if (response.success) {
        rawDispatch({
          type: TRIP_ACTIONS.SYNC_SUCCESS,
          payload: mutations.map((mutation) => mutation.id),
        })
      } else {
        console.error(
          'Server did not confirm synchronization',
        )
      }
    } catch (error) {
      if (error.status === 500) {
        rawDispatch({
          type: TRIP_ACTIONS.SYNC_FAILURE,
          payload: mutations,
        })

        setToast({
          message:
            'Synchronization failed. Your changes were rolled back.',
          type: 'error',
        })

        console.error(
          'Sync failed. Changes were rolled back.',
        )
      } else if (error.status === 409) {
        rawDispatch({
          type: TRIP_ACTIONS.SET_CONFLICTS,
          payload: {
            mutations,
            message: 'A synchronization conflict occurred.',
            serverTrip: error.data?.serverTrip || null,
          },
        })

        console.error('Sync conflict detected.')
      } else {
        console.error(
          'Background sync failed:',
          error,
        )
      }
    } finally {
      syncInProgress.current = false
    }
  }, [])

  const retryLoadTrip = useCallback(async () => {
    if (isRetrying) return

    setIsRetrying(true)
    setLoadError(null)

    try {
      const serverTrip = await api.getTrip()

      rawDispatch({
        type: TRIP_ACTIONS.HYDRATE_TRIP,
        payload: serverTrip,
      })
    } catch (error) {
      console.error(
        'Failed to reload trip from API:',
        error,
      )

      setLoadError(
        'We could not load your trip. Please check your connection and try again.',
      )
    } finally {
      setIsRetrying(false)
    }
  }, [isRetrying])

  useEffect(() => {
    let cancelled = false

    const loadTrip = async () => {
      const savedData = storage.loadTrip()

      if (savedData) {
        if (!cancelled) {
          rawDispatch({
            type: TRIP_ACTIONS.HYDRATE_TRIP,
            payload: savedData,
          })
        }

        return
      }

      try {
        const serverTrip = await api.getTrip()

        if (!cancelled) {
          rawDispatch({
            type: TRIP_ACTIONS.HYDRATE_TRIP,
            payload: serverTrip,
          })
        }
      } catch (error) {
        console.error(
          'Failed to load trip from API:',
          error,
        )

        if (!cancelled) {
          setLoadError(
            'We could not load your trip. Please check your connection and try again.',
          )

          rawDispatch({
            type: TRIP_ACTIONS.HYDRATE_TRIP,
            payload: null,
          })
        }
      }
    }

    loadTrip()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (
      !state.isLoading &&
      !loadError &&
      !isRetrying
    ) {
      storage.saveTrip(
        state.trip,
        state.pendingMutations,
        state.conflicts,
      )
    }
  }, [
    state.trip,
    state.pendingMutations,
    state.conflicts,
    state.isLoading,
    loadError,
    isRetrying,
  ])

  useEffect(() => {
    const updateConnection = () => {
      const offline = !navigator.onLine

      dispatch({
        type: TRIP_ACTIONS.SET_CONNECTION_STATUS,
        payload: offline,
      })

      if (!offline) {
        syncPendingMutations()
      }
    }

    window.addEventListener('online', updateConnection)
    window.addEventListener('offline', updateConnection)

    return () => {
      window.removeEventListener(
        'online',
        updateConnection,
      )

      window.removeEventListener(
        'offline',
        updateConnection,
      )
    }
  }, [dispatch, syncPendingMutations])

  useEffect(() => {
    const interval = window.setInterval(() => {
      syncPendingMutations()
    }, 30000)

    return () => {
      window.clearInterval(interval)
    }
  }, [syncPendingMutations])

  useEffect(() => {
    const handleKeyboard = (event) => {
      const target = event.target

      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target.isContentEditable

      if (isTyping) return

      if (!(event.ctrlKey || event.metaKey)) return

      const key = event.key.toLowerCase()

      if (key === 'z') {
        event.preventDefault()

        dispatch({
          type: event.shiftKey ? 'REDO' : 'UNDO',
        })
      }

      if (key === 'y') {
        event.preventDefault()

        dispatch({
          type: 'REDO',
        })
      }
    }

    window.addEventListener('keydown', handleKeyboard)

    return () => {
      window.removeEventListener(
        'keydown',
        handleKeyboard,
      )
    }
  }, [dispatch])

  return (
    <>
      <TripContext.Provider
        value={{
          state,
          dispatch,
          loadError,
          retryLoadTrip,
          isRetrying,
        }}
      >
        {children}
      </TripContext.Provider>

      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={closeToast}
      />
    </>
  )
}