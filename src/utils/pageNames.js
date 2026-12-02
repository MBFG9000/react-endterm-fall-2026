// Human names for app paths — used in "Log in to open Sprints" notices.
const NAMES = [
  [/^\/tasks\/new$/, 'the new task form'],
  [/^\/tasks\/[^/]+\/edit$/, 'the task editor'],
  [/^\/sprints\/[^/]+$/, 'this sprint'],
  [/^\/sprints$/, 'Sprints'],
  [/^\/dashboard$/, 'the Dashboard'],
  [/^\/profile\/bookmarks$/, 'your bookmarks'],
  [/^\/profile/, 'your profile'],
]

export function pageNameFor(pathname = '') {
  const match = NAMES.find(([re]) => re.test(pathname))
  return match ? match[1] : 'this page'
}
