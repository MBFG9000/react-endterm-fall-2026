import { useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import Button from '../Button/Button'
import styles from './UpdatePrompt.module.css'

/**
 * Registers the service worker (vite-plugin-pwa, registerType 'autoUpdate').
 * When a new version has been installed and activated, instead of reloading
 * the page under the user's hands we show "New version available — Reload".
 */
export default function UpdatePrompt() {
  const [needReload, setNeedReload] = useState(false)

  useRegisterSW({
    onNeedReload: () => setNeedReload(true),
    onRegisterError: (error) => console.error('Service worker registration failed', error),
  })

  if (!needReload) return null
  return (
    <div className={styles.bar} role="alert">
      <span>A new version of TeamTracker is available.</span>
      <span className={styles.actions}>
        <Button onClick={() => window.location.reload()}>Reload</Button>
        <Button variant="secondary" onClick={() => setNeedReload(false)}>
          Later
        </Button>
      </span>
    </div>
  )
}
