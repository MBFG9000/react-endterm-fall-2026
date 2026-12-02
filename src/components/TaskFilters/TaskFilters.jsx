import { useState } from 'react'
import Input from '../Input/Input'
import Select from '../Select/Select'
import Button from '../Button/Button'
import { useSearchInput } from '../../hooks/useSearchInput'
import {
  ASSIGNEE_ME,
  ASSIGNEE_NONE,
  SORT_OPTIONS,
  SPRINT_BACKLOG,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_TYPES,
} from '../../utils/constants'
import styles from './TaskFilters.module.css'

/** Search + 5 filters + sort. Only renders controls; values live in the URL (useTaskQueryParams). */
export default function TaskFilters({ params, setParams, clearFilters, hasFilters, members, sprints, isSignedIn }) {
  // Debounced (400 ms) search box synced with ?q=
  const [search, setSearch] = useSearchInput(params.q, (q) => setParams({ q }))

  const assigneeOptions = [
    ...(isSignedIn ? [{ value: ASSIGNEE_ME, label: 'Assigned to me' }] : []),
    { value: ASSIGNEE_NONE, label: 'Unassigned' },
    ...members.map((m) => ({ value: m.uid, label: m.name })),
  ]
  const sprintOptions = [
    { value: SPRINT_BACKLOG, label: 'Backlog (no sprint)' },
    ...sprints.map((s) => ({ value: s.id, label: s.name })),
  ]

  const change = (key) => (e) => setParams({ [key]: e.target.value })

  // Phones: only Search is visible; the rest folds behind "Filters (n)" so tasks show on the first screen.
  const [showMore, setShowMore] = useState(false)
  const activeCount = ['status', 'priority', 'type', 'assignee', 'sprint'].filter((key) => params[key]).length

  return (
    <section className={styles.filters} aria-label="Search and filters">
      <div className={`${styles.control} ${styles.search}`}>
        <label htmlFor="task-search" className={styles.label}>
          Search
        </label>
        <Input
          id="task-search"
          type="search"
          placeholder="Title or key, e.g. WEB-12"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <button
        type="button"
        className={styles.moreToggle}
        aria-expanded={showMore}
        aria-controls="more-filters"
        onClick={() => setShowMore((v) => !v)}
      >
        {showMore ? 'Hide filters' : `Filters${activeCount ? ` (${activeCount})` : ''} & sort`}
      </button>

      <div id="more-filters" className={`${styles.more} ${showMore ? styles.moreOpen : ''}`}>
        <div className={styles.row}>
          <FilterSelect
            id="f-status"
            label="Status"
            placeholder="All statuses"
            options={TASK_STATUSES}
            value={params.status}
            onChange={change('status')}
          />
          <FilterSelect
            id="f-priority"
            label="Priority"
            placeholder="All priorities"
            options={TASK_PRIORITIES}
            value={params.priority}
            onChange={change('priority')}
          />
          <FilterSelect
            id="f-type"
            label="Type"
            placeholder="All types"
            options={TASK_TYPES}
            value={params.type}
            onChange={change('type')}
          />
          <FilterSelect
            id="f-assignee"
            label="Assignee"
            placeholder="Anyone"
            options={assigneeOptions}
            value={params.assignee}
            onChange={change('assignee')}
          />
          <FilterSelect
            id="f-sprint"
            label="Sprint"
            placeholder="All sprints"
            options={sprintOptions}
            value={params.sprint}
            onChange={change('sprint')}
          />
        </div>

        <div className={styles.row}>
          {/* One choice instead of "Sort by" + a separate Asc/Desc button. */}
          <FilterSelect
            id="f-sort"
            label="Sort"
            options={SORT_OPTIONS}
            value={`${params.sort}:${params.order}`}
            onChange={(e) => {
              const [sort, order] = e.target.value.split(':')
              setParams({ sort, order })
            }}
          />
          {hasFilters && (
            <div className={styles.control}>
              <span className={styles.label}>&nbsp;</span>
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function FilterSelect({ id, label, ...rest }) {
  return (
    <div className={styles.control}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <Select id={id} {...rest} />
    </div>
  )
}
