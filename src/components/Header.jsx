function Header() {
  return (
    <header className="border-b border-slate-200 bg-white px-6 py-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:px-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Smart Trip Planner
          </h1>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Plan your perfect journey
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full bg-green-100 px-4 py-2 text-sm font-medium text-green-700 dark:bg-green-950 dark:text-green-300">
          <span
            className="h-2 w-2 rounded-full bg-green-500"
            aria-hidden="true"
          />

          <span>Trip Workspace</span>
        </div>
      </div>
    </header>
  )
}

export default Header