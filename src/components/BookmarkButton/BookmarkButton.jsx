import Icon from '../Icon/Icon'
import styles from './BookmarkButton.module.css'

/** Star toggle. aria-pressed tells screen readers whether it's on. */
export default function BookmarkButton({ isBookmarked, onToggle, taskKey }) {
  return (
    <button
      type="button"
      className={`${styles.star} ${isBookmarked ? styles.on : ''}`}
      aria-pressed={isBookmarked}
      aria-label={isBookmarked ? `Remove ${taskKey} from bookmarks` : `Bookmark ${taskKey}`}
      title={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
      onClick={onToggle}
    >
      <Icon name="star" size={18} filled={isBookmarked} />
    </button>
  )
}
