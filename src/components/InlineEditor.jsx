import { useState } from 'react'

function InlineEditor({
  value,
  onSave,
  onCancel,
  placeholder = 'Enter name',
}) {
  const [text, setText] = useState(value || '')

  const handleSubmit = (event) => {
    event.preventDefault()

    if (!text.trim()) return

    onSave(text.trim())
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <input
        type="text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 rounded-lg border border-blue-400 p-2 outline-none focus:ring-2 focus:ring-blue-400 dark:bg-slate-800 dark:text-white"
      />

      <button
        type="submit"
        className="rounded-lg bg-blue-600 px-3 py-2 text-white hover:bg-blue-700"
        aria-label="Save changes"
      >
        ✓
      </button>

      <button
        type="button"
        onClick={onCancel}
        className="rounded-lg border px-3 py-2 dark:border-slate-600 dark:text-white"
        aria-label="Cancel editing"
      >
        ✕
      </button>
    </form>
  )
}

export default InlineEditor