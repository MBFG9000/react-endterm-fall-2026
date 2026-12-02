import { useEffect } from 'react'

/** Sets the browser tab title: "Tasks · TeamTracker". Pass a falsy title to show just the app name. */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · TeamTracker` : 'TeamTracker'
  }, [title])
}
