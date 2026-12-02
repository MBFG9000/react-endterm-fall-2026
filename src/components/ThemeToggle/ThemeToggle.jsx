import { usePreferences } from '../../hooks/usePreferences'
import { useToast } from '../../hooks/useToast'
import Icon from '../Icon/Icon'
import styles from './ThemeToggle.module.css'

/** Light/dark switch in the header. Works for guests too (saved in this browser). */
export default function ThemeToggle() {
  const { theme, setTheme } = usePreferences()
  const toast = useToast()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button
      type="button"
      className={styles.toggle}
      onClick={() => setTheme(next).catch((error) => toast.error(error))}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
    </button>
  )
}
