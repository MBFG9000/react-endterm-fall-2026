import { useState } from 'react'
import Avatar from '../Avatar/Avatar'
import Button from '../Button/Button'
import TextArea from '../TextArea/TextArea'
import { SkeletonList } from '../Skeleton/Skeleton'
import ErrorMessage from '../ErrorMessage/ErrorMessage'
import { validateComment } from '../../utils/validators'
import { formatDateTime } from '../../utils/formatters'
import { useToast } from '../../hooks/useToast'
import styles from './TaskSections.module.css'

export default function TaskComments({ query, canEdit, currentUid, onAdd, onEdit, onDelete, readOnlyHint }) {
  const items = query.data?.items ?? []
  return (
    <section className={styles.section} aria-labelledby="comments-title">
      <h2 id="comments-title">Comments</h2>
      {query.error ? (
        <ErrorMessage error={query.error} onRetry={query.refetch} />
      ) : query.isLoading && !query.data ? (
        <SkeletonList count={2} height={60} />
      ) : items.length === 0 ? (
        <p className={styles.muted}>No comments yet.</p>
      ) : (
        <ul className={styles.list}>
          {items.map((comment) => (
            <Comment
              key={comment.id}
              comment={comment}
              isMine={comment.authorId === currentUid}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
      {canEdit ? (
        <CommentForm onSubmit={onAdd} />
      ) : (
        readOnlyHint && <p className={styles.hint}>{readOnlyHint('comment')}</p>
      )}
    </section>
  )
}

function Comment({ comment, isMine, onEdit, onDelete }) {
  const [isEditing, setIsEditing] = useState(false)
  return (
    <li className={styles.row}>
      <Avatar name={comment.authorName} size={28} />
      <div className={styles.rowBody}>
        <div className={styles.commentHead}>
          <strong>{comment.authorName}</strong>
          <span className={styles.muted}>
            {formatDateTime(comment.createdAt)}
            {comment.updatedAt && comment.updatedAt - comment.createdAt > 1000 ? ' · edited' : ''}
          </span>
        </div>
        {isEditing ? (
          <CommentForm
            initialText={comment.text}
            submitLabel="Save"
            onCancel={() => setIsEditing(false)}
            onSubmit={async (text) => {
              await onEdit(comment.id, text)
              setIsEditing(false)
            }}
          />
        ) : (
          <p className={styles.commentText}>{comment.text}</p>
        )}
      </div>
      {isMine && !isEditing && (
        <div className={styles.rowActions}>
          <Button variant="ghost" onClick={() => setIsEditing(true)}>
            Edit
          </Button>
          <Button variant="ghost" onClick={() => onDelete(comment.id)}>
            Delete
          </Button>
        </div>
      )}
    </li>
  )
}

function CommentForm({ initialText = '', submitLabel = 'Add comment', onSubmit, onCancel }) {
  const toast = useToast()
  const [text, setText] = useState(initialText)
  const [error, setError] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const id = initialText ? 'edit-comment' : 'new-comment'

  async function handleSubmit(event) {
    event.preventDefault()
    const message = validateComment(text)
    setError(message)
    if (message) return
    setIsSaving(true)
    try {
      await onSubmit(text)
      if (!initialText) setText('')
    } catch (e) {
      toast.error(e)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={styles.commentForm}>
      <label htmlFor={id} className="visually-hidden">
        Comment
      </label>
      <TextArea
        id={id}
        rows={3}
        maxLength={1000}
        placeholder="Write a comment…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        hasError={Boolean(error)}
        aria-describedby={`${id}-error`}
      />
      <p id={`${id}-error`} className={styles.error} aria-live="polite">
        {error ? `⚠ ${error}` : ''}
      </p>
      <div className={styles.formActions}>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" isLoading={isSaving}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
