const EXCHANGE_RATES = {
  EGP: 1,
  USD: 50,
  EUR: 54,
}

function formatCurrency(amount, currency) {
  const converted =
    Number(amount || 0) / (EXCHANGE_RATES[currency] || 1)

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(converted)
  } catch {
    return `${converted.toFixed(2)} ${currency}`
  }
}

function Toolbar({
  search,
  setSearch,
  selectedTag,
  setSelectedTag,
  totalCost,
  budget,
  currency,
  activityCount,
}) {
  const tags = [
    'All',
    'Food',
    'Transit',
    'Sightseeing',
    'Hotel',
    'Shopping',
  ]

  const safeBudget = Number(budget || 0)
  const safeTotalCost = Number(totalCost || 0)

  const remainingBudget = safeBudget - safeTotalCost

  const spendingPercentage =
    safeBudget > 0
      ? (safeTotalCost / safeBudget) * 100
      : 0

  const progressWidth = Math.min(
    Math.max(spendingPercentage, 0),
    100,
  )

  const isOverBudget = remainingBudget < 0

  return (
    <section
      className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900"
      aria-label="Trip overview and activity filters"
    >
      {/* Statistics */}
      <div className="mb-6 grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Total Budget */}
        <div className="rounded-lg bg-slate-50 p-4 dark:bg-slate-800">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Total Budget
          </p>

          <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {formatCurrency(safeBudget, currency)}
          </h2>
        </div>

        <div className="rounded-lg bg-slate-50 p-4 dark:bg-slate-800">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Total Expenses
          </p>

          <h2 className="mt-2 text-2xl font-bold text-blue-600">
            {formatCurrency(safeTotalCost, currency)}
          </h2>
        </div>

        <div className="rounded-lg bg-slate-50 p-4 dark:bg-slate-800">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Total Activities
          </p>

          <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {activityCount}
          </h2>
        </div>
      </div>

      <div className="mb-6">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Budget Usage
          </h3>

          <span
            className={`text-sm font-semibold ${
              isOverBudget
                ? 'text-red-600'
                : 'text-green-600'
            }`}
          >
            {spendingPercentage.toFixed(1)}%
          </span>
        </div>

        <div
          className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
          role="progressbar"
          aria-label="Budget usage"
          aria-valuenow={progressWidth}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuetext={`${spendingPercentage.toFixed(1)}% of budget used`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isOverBudget ? 'bg-red-500' : 'bg-blue-600'
            }`}
            style={{ width: `${progressWidth}%` }}
          />
        </div>

        <p
          role="status"
          aria-live="polite"
          className={`mt-2 text-sm ${
            isOverBudget
              ? 'font-medium text-red-600'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {isOverBudget
            ? `Over budget by ${formatCurrency(Math.abs(remainingBudget), currency)}`
            : `${formatCurrency(remainingBudget, currency)} remaining`}
        </p>
      </div>

      <div className="mb-4">
        <label
          htmlFor="activity-search"
          className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Search Activities
        </label>

        <input
          id="activity-search"
          type="search"
          placeholder="Search activities..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
      </div>

      <fieldset>
        <legend className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">
          Filter by Category
        </legend>

        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              aria-pressed={selectedTag === tag}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                selectedTag === tag
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </fieldset>
    </section>
  )
}

export default Toolbar