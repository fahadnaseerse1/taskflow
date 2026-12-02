import { useTheme } from '../context/useTheme'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === 'dark'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      onClick={toggleTheme}
      className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-line bg-page px-3 py-2 text-sm font-medium text-ink"
    >
      <span>Night mode</span>
      <span className="relative h-[22px] w-[38px] rounded-full bg-line">
        <span
          className={`absolute top-[3px] h-4 w-4 rounded-full bg-acc transition-all ${
            dark ? 'left-[19px]' : 'left-[3px]'
          }`}
        />
      </span>
    </button>
  )
}