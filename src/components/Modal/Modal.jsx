import { useEffect, useRef } from 'react'
import Icon from '../Icon/Icon'
import styles from './Modal.module.css'

/**
 * Uses the native <dialog> element: showModal() gives us for free
 * a focus trap, Esc to close, a backdrop and correct screen-reader behaviour.
 */
export default function Modal({ isOpen, title, onClose, children }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="modal-title"
      // Esc key / close() fire 'close' — tell the parent so its state stays in sync.
      onClose={onClose}
      // Click on the backdrop (outside the box) closes the modal.
      onClick={(e) => e.target === dialogRef.current && onClose()}
    >
      {isOpen && (
        <div className={styles.content}>
          <header className={styles.header}>
            <h2 id="modal-title" className={styles.title}>
              {title}
            </h2>
            <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
              <Icon name="close" size={18} />
            </button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  )
}
