import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePreferences } from './usePreferences'
import {
  ASSIGNEE_ME,
  ASSIGNEE_NONE,
  PAGE_SIZES,
  SORT_FIELDS,
  SPRINT_BACKLOG,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_TYPES,
} from '../utils/constants'

// Everything about the task list lives in the URL (?status=review&page=2),
// so it survives refresh, back/forward and can be shared as a link.

const ID_PATTERN = /^[\w-]{1,128}$/
const oneOf = (list, value) => (list.some((item) => item.value === value) ? value : '')
const isId = (value) => (value && ID_PATTERN.test(value) ? value : '')

/** Reads + validates params. Anything invalid falls back to the default. */
function parseParams(searchParams, defaultPageSize) {
  const get = (key) => searchParams.get(key) ?? ''
  const page = Number.parseInt(get('page'), 10)
  const pageSize = Number.parseInt(get('pageSize'), 10)
  const assignee = get('assignee')
  const sprint = get('sprint')
  return {
    q: get('q').slice(0, 50),
    status: oneOf(TASK_STATUSES, get('status')),
    priority: oneOf(TASK_PRIORITIES, get('priority')),
    type: oneOf(TASK_TYPES, get('type')),
    assignee: [ASSIGNEE_ME, ASSIGNEE_NONE].includes(assignee) ? assignee : isId(assignee),
    sprint: sprint === SPRINT_BACKLOG ? sprint : isId(sprint),
    sort: oneOf(SORT_FIELDS, get('sort')) || 'createdAt',
    order: get('order') === 'asc' ? 'asc' : 'desc',
    page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
    pageSize: PAGE_SIZES.includes(pageSize) ? pageSize : defaultPageSize,
  }
}

const FILTER_KEYS = ['q', 'status', 'priority', 'type', 'assignee', 'sprint']

export function useTaskQueryParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { pageSize: defaultPageSize } = usePreferences()

  // useMemo: a stable object while the URL is unchanged -> useFetch won't refetch.
  const params = useMemo(() => parseParams(searchParams, defaultPageSize), [searchParams, defaultPageSize])

  /** Changes some params. Any change other than `page` resets to page 1. */
  const setParams = useCallback(
    (updates) => {
      setSearchParams((current) => {
        const next = { ...parseParams(current, defaultPageSize), ...updates }
        if (!('page' in updates)) next.page = 1
        // Only non-default values go into the URL, to keep links short.
        const url = new URLSearchParams()
        for (const key of FILTER_KEYS) if (next[key]) url.set(key, next[key])
        if (next.sort !== 'createdAt') url.set('sort', next.sort)
        if (next.order !== 'desc') url.set('order', next.order)
        if (next.page !== 1) url.set('page', String(next.page))
        if (next.pageSize !== defaultPageSize) url.set('pageSize', String(next.pageSize))
        return url
      })
    },
    [setSearchParams, defaultPageSize],
  )

  const clearFilters = useCallback(() => setSearchParams(new URLSearchParams()), [setSearchParams])

  const hasFilters = FILTER_KEYS.some((key) => params[key])

  return { params, setParams, clearFilters, hasFilters }
}
