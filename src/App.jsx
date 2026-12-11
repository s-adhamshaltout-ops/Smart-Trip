import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { TripProvider } from './context/TripProvider'
import { useTrip } from './context/useTrip'
import { TRIP_ACTIONS } from './context/tripReducer'

import Header from './components/Header'
import Toolbar from './components/Toolbar'
import ItineraryBoard from './components/ItineraryBoard'

const ConflictModal = lazy(
  () => import('./components/ConflictModal'),
)

const CATEGORIES = [
  'All',
  'Food',
  'Transit',
  'Sightseeing',
  'Hotel',
  'Shopping',
]

function getFiltersFromURL() {
  const params = new URLSearchParams(window.location.search)

  const tag = params.get('tag')
  const query = params.get('q')

  return {
    search: query || '',
    selectedTag: CATEGORIES.includes(tag) ? tag : 'All',
  }
}

function TripContent() {
  const {
    state,
    dispatch,
    loadError,
    retryLoadTrip,
    isRetrying,
  } = useTrip()

  const [search, setSearch] = useState(
    () => getFiltersFromURL().search,
  )

  const [selectedTag, setSelectedTag] = useState(
    () => getFiltersFromURL().selectedTag,
  )

  const [theme, setTheme] = useState(
    () => localStorage.getItem('trip-theme') || 'light',
  )

  const [currency, setCurrency] = useState(
    () => localStorage.getItem('trip-currency') || 'EGP',
  )

  useEffect(() => {
    document.documentElement.classList.toggle(
      'dark',
      theme === 'dark',
    )

    localStorage.setItem('trip-theme', theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem('trip-currency', currency)
  }, [currency])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)

    if (search.trim()) {
      params.set('q', search.trim())
    } else {
      params.delete('q')
    }

    if (selectedTag !== 'All') {
      params.set('tag', selectedTag)
    } else {
      params.delete('tag')
    }

    const queryString = params.toString()

    const newURL = queryString
      ? `${window.location.pathname}?${queryString}`
      : window.location.pathname

    window.history.replaceState({}, '', newURL)
  }, [search, selectedTag])

  useEffect(() => {
    const handlePopState = () => {
      const filters = getFiltersFromURL()

      setSearch(filters.search)
      setSelectedTag(filters.selectedTag)
    }

    window.addEventListener('popstate', handlePopState)

    return () => {
      window.removeEventListener('popstate', handlePopState)
    }
  }, [])

  useEffect(() => {
    const handleKeyboard = (event) => {
      const activeElement = document.activeElement

      const isTyping =
        activeElement?.tagName === 'INPUT' ||
        activeElement?.tagName === 'TEXTAREA' ||
        activeElement?.tagName === 'SELECT' ||
        activeElement?.isContentEditable

      const modifier = event.ctrlKey || event.metaKey

      if (!modifier || isTyping) return

      const key = event.key.toLowerCase()

      if (key === 'n') {
        event.preventDefault()

        const firstDay = state.trip.days.find(
          (day) => !day.archived,
        )

        if (!firstDay) return

        const title = window.prompt('Enter activity title:')

        if (!title?.trim()) return

        dispatch({
          type: TRIP_ACTIONS.ADD_ACTIVITY,
          payload: {
            dayId: firstDay.id,
            activity: {
              id: crypto.randomUUID(),
              title: title.trim(),
              notes: '',
              duration: 60,
              cost: 0,
              tags: [],
              version: 1,
              lastModifiedAt: new Date().toISOString(),
            },
          },
        })
      }
    }

    window.addEventListener('keydown', handleKeyboard)

    return () => {
      window.removeEventListener('keydown', handleKeyboard)
    }
  }, [dispatch, state.trip.days])

  const statistics = useMemo(() => {
    const activeDays = state.trip.days.filter(
      (day) => !day.archived,
    )

    const activities = activeDays.flatMap(
      (day) => day.activities,
    )

    const totalCost = activities.reduce(
      (total, activity) =>
        total + Number(activity.cost || 0),
      0,
    )

    return {
      totalCost,
      activityCount: activities.length,
    }
  }, [state.trip.days])

  if (state.isLoading || isRetrying) {
    return (
      <main
        className="min-h-screen bg-slate-50 p-6 dark:bg-slate-950"
        aria-busy="true"
        aria-label="Loading trip workspace"
      >
        <p
          role="status"
          className="sr-only"
        >
          Loading your trip workspace. Please wait.
        </p>

        <div
          className="mx-auto max-w-7xl animate-pulse space-y-6"
          aria-hidden="true"
        >
          <div className="h-20 rounded-xl bg-slate-200 dark:bg-slate-800" />

          <div className="h-40 rounded-xl bg-slate-200 dark:bg-slate-800" />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800"
              />
            ))}
          </div>
        </div>
      </main>
    )
  }

  if (loadError) {
    return (
      <main
        className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center dark:bg-slate-950"
        role="alert"
      >
        <div className="max-w-md rounded-xl border border-red-200 bg-white p-8 shadow-sm dark:border-red-900 dark:bg-slate-900">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Unable to Load Your Trip
          </h1>

          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            {loadError}
          </p>

          <button
            type="button"
            onClick={retryLoadTrip}
            className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Try Again
          </button>
        </div>
      </main>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-white">
      <Header />

      <main className="mx-auto max-w-7xl p-6">
        <div
          className="mb-5 flex flex-wrap items-center gap-3"
          aria-label="Workspace controls"
        >
          <button
            type="button"
            onClick={() => dispatch({ type: 'UNDO' })}
            aria-label="Undo last change"
            aria-keyshortcuts="Control+Z Meta+Z"
            className="rounded-lg border border-slate-200 bg-white px-5 py-2 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            ↶ Undo
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: 'REDO' })}
            aria-label="Redo last change"
            aria-keyshortcuts="Control+Y Meta+Y Control+Shift+Z Meta+Shift+Z"
            className="rounded-lg border border-slate-200 bg-white px-5 py-2 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            ↷ Redo
          </button>

          <button
            type="button"
            onClick={() =>
              setTheme((current) =>
                current === 'light' ? 'dark' : 'light',
              )
            }
            aria-label="Toggle dark and light mode"
            aria-pressed={theme === 'dark'}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            {theme === 'light'
              ? '🌙 Dark Mode'
              : '☀️ Light Mode'}
          </button>

          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
            <label
              htmlFor="currency-selector"
              className="text-sm"
            >
              Currency:
            </label>

            <select
              id="currency-selector"
              value={currency}
              onChange={(event) =>
                setCurrency(event.target.value)
              }
              className="rounded bg-transparent outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
            >
              <option value="EGP">L.E.</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
          </div>

          <div
            className="ml-auto text-xs text-slate-500 dark:text-slate-400"
            aria-label="Keyboard shortcuts"
          >
            <span>
              <kbd>Ctrl</kbd> + <kbd>Z</kbd>: Undo
            </span>

            <span aria-hidden="true"> | </span>

            <span>
              <kbd>Ctrl</kbd> + <kbd>Y</kbd>: Redo
            </span>

            <span aria-hidden="true"> | </span>

            <span>
              <kbd>Ctrl</kbd> + <kbd>N</kbd>: Quick Add
            </span>
          </div>
        </div>

        <Toolbar
          search={search}
          setSearch={setSearch}
          selectedTag={selectedTag}
          setSelectedTag={setSelectedTag}
          totalCost={statistics.totalCost}
          budget={state.trip.budget}
          currency={currency}
          activityCount={statistics.activityCount}
        />

        <ItineraryBoard
          search={search}
          selectedTag={selectedTag}
          currency={currency}
        />
      </main>

      <Suspense
        fallback={
          <p
            role="status"
            className="sr-only"
          >
            Loading conflict dialog...
          </p>
        }
      >
        <ConflictModal />
      </Suspense>
    </div>
  )
}

function App() {
  return (
    <TripProvider>
      <TripContent />
    </TripProvider>
  )
}

export default App