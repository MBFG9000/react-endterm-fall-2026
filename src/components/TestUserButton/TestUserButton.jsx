import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import Button from '../Button/Button'
import Icon from '../Icon/Icon'
import styles from './TestUserButton.module.css'

/**
 * "I am a test user" — one click signs in to a shared demo account with member rights
 * in the Demo Workspace, so a reviewer can try every feature without signing up.
 * redirectTo: where to go after signing in (auth pages redirect by themselves, so omit it there).
 */
export default function TestUserButton({ redirectTo, className = '' }) {
  const { loginAsTestUser, isLoading } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  async function handleClick() {
    try {
      await loginAsTestUser()
      toast.success('Signed in as Test User — everything is unlocked')
      if (redirectTo) navigate(redirectTo)
    } catch (error) {
      toast.error(error)
    }
  }

  return (
    <div className={`${styles.wrapper} ${className}`}>
      <Button variant="secondary" className={styles.button} onClick={handleClick} isLoading={isLoading}>
        <Icon name="user" size={17} />
        I am a test user
      </Button>
      <p className={styles.hint}>Shared demo account — no sign-up needed, full access to the Demo Workspace.</p>
    </div>
  )
}
