import { memo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { PriorityBadge } from '../Badge/TaskBadges'
import Avatar from '../Avatar/Avatar'
import Icon from '../Icon/Icon'
import { TASK_STATUSES, labelOf } from '../../utils/constants'
import { formatHours, isOverdue } from '../../utils/formatters'
import styles from './Kanban.module.css'

/**
 * Kanban board with @dnd-kit:
 * - each column is a DROPPABLE (id = status), each card is a DRAGGABLE (id = task id);
 * - PointerSensor = mouse/touch, KeyboardSensor = Space to pick up, arrows to move, Space to drop;
 * - every card also has a "Move to" select — the simplest keyboard/screen-reader option.
 * onMove(taskId, newStatus) is optimistic in useSprintPlanning.
 */
export default function KanbanBoard({ columns, canEdit, onMove, onLogTime }) {
  const [activeTask, setActiveTask] = useState(null)

  const sensors = useSensors(
    // distance: a small move is needed to start dragging, so clicks on links/buttons still work
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragStart(event) {
    setActiveTask(event.active.data.current?.task ?? null)
  }

  function handleDragEnd(event) {
    setActiveTask(null)
    const { active, over } = event
    if (!over) return
    // `over` is a column (id = status) or a card inside a column.
    const newStatus = over.data.current?.status
    if (newStatus) onMove(active.id, newStatus)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveTask(null)}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) => `Picked up ${active.data.current?.task?.key}.`,
          onDragOver: ({ over }) => (over ? `Over ${labelOf(TASK_STATUSES, over.data.current?.status)}.` : ''),
          onDragEnd: ({ active, over }) =>
            over
              ? `Moved ${active.data.current?.task?.key} to ${labelOf(TASK_STATUSES, over.data.current?.status)}.`
              : 'Dropped.',
          onDragCancel: () => 'Move cancelled.',
        },
      }}
    >
      <div className={styles.board}>
        {columns.map((column) => (
          <Column key={column.value} column={column} canEdit={canEdit} onMove={onMove} onLogTime={onLogTime} />
        ))}
      </div>
      <DragOverlay>
        {activeTask ? (
          <div className={styles.overlay}>
            <CardBody task={activeTask} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

function Column({ column, canEdit, onMove, onLogTime }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.value, data: { status: column.value } })
  return (
    <section
      ref={setNodeRef}
      className={`${styles.column} ${isOver ? styles.columnOver : ''}`}
      aria-label={column.label}
    >
      <header className={styles.columnHeader}>
        <h3>
          <span className={`${styles.dot} ${styles[column.value]}`} aria-hidden="true" />
          {column.label}
        </h3>
        <span className={styles.count}>{column.tasks.length}</span>
      </header>
      <ul className={styles.cards}>
        {column.tasks.map((task) => (
          <DraggableCard key={task.id} task={task} canEdit={canEdit} onMove={onMove} onLogTime={onLogTime} />
        ))}
        {column.tasks.length === 0 && <li className={styles.empty}>{canEdit ? 'Drop tasks here' : 'No tasks'}</li>}
      </ul>
    </section>
  )
}

// memo: while dragging, only the moving card re-renders, not all of them.
const DraggableCard = memo(function DraggableCard({ task, canEdit, onMove, onLogTime }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
    data: { task, status: task.status },
    disabled: !canEdit,
  })
  // "Move to" and "Log time" stay hidden behind the ⋯ button, so the board isn't full of repeated controls.
  const [menuOpen, setMenuOpen] = useState(false)
  const menuId = `card-menu-${task.id}`
  return (
    <li ref={setNodeRef} className={`${styles.card} ${isDragging ? styles.dragging : ''}`}>
      <CardBody
        task={task}
        handle={
          canEdit && (
            <button
              type="button"
              className={styles.handle}
              aria-label={`Drag ${task.key}`}
              {...attributes}
              {...listeners}
            >
              <Icon name="grip" size={16} strokeWidth={3} />
            </button>
          )
        }
        menuButton={
          canEdit && (
            <button
              type="button"
              className={`${styles.menuButton} ${menuOpen ? styles.menuButtonOpen : ''}`}
              aria-expanded={menuOpen}
              aria-controls={menuId}
              aria-label={`More actions for ${task.key}`}
              title="Move or log time"
              onClick={() => setMenuOpen((v) => !v)}
            >
              <Icon name="more" size={16} strokeWidth={2.6} />
            </button>
          )
        }
      />
      {canEdit && menuOpen && (
        <div id={menuId} className={styles.cardActions} onKeyDown={(e) => e.key === 'Escape' && setMenuOpen(false)}>
          <label className={styles.moveLabel}>
            <span className="visually-hidden">Move {task.key} to</span>
            <select
              className={styles.move}
              value={task.status}
              onChange={(e) => {
                setMenuOpen(false)
                onMove(task.id, e.target.value)
              }}
            >
              {TASK_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={styles.logButton}
            onClick={() => {
              setMenuOpen(false)
              onLogTime(task)
            }}
          >
            + Log time
          </button>
        </div>
      )}
    </li>
  )
})

function CardBody({ task, handle, menuButton }) {
  const overdue = isOverdue(task)
  return (
    <div className={styles.cardBody}>
      <div className={styles.cardTop}>
        {handle}
        <span className={styles.key}>{task.key}</span>
        <PriorityBadge priority={task.priority} />
        {menuButton}
      </div>
      {/* The title link is stretched over the whole card: click anywhere to open the task.
          The drag handle, "Move to" select and "Log time" sit above it and keep their own clicks. */}
      <p className={styles.title}>
        <Link to={`/tasks/${task.id}`} className={styles.open}>
          {task.title}
        </Link>
      </p>
      <div className={styles.cardMeta}>
        <span className={styles.assignee}>
          <Avatar name={task.assignee?.name || '?'} size={20} />
          {task.assignee?.name || 'Unassigned'}
        </span>
        <span>
          {formatHours(task.spentHours)}/{formatHours(task.estimateHours)}
        </span>
        {overdue && <strong className={styles.overdue}>Overdue</strong>}
      </div>
    </div>
  )
}
