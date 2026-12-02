import Button from '../Button/Button'
import Select from '../Select/Select'
import { PAGE_SIZES } from '../../utils/constants'
import styles from './Pagination.module.css'

const PAGE_SIZE_OPTIONS = PAGE_SIZES.map((size) => ({ value: String(size), label: `${size} / page` }))

// 1 … 4 5 [6] 7 8 … 13 — first, last and two pages around the current one.
function pageList(page, totalPages) {
  const pages = []
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p)
    else if (pages[pages.length - 1] !== '…') pages.push('…')
  }
  return pages
}

/**
 * Prev / numbered pages / Next + page size.
 * totalPages can be null (offline: total unknown) — then only Prev/Next, Next enabled while pages are full.
 */
export default function Pagination({ page, totalPages, pageSize, hasMore, onPageChange, onPageSizeChange }) {
  const canNext = totalPages ? page < totalPages : hasMore
  return (
    <nav className={styles.pagination} aria-label="Pagination">
      <div className={styles.pager}>
        <Button variant="secondary" className={styles.step} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          ← Prev
        </Button>
        {totalPages ? (
          <ul className={styles.pages}>
            {pageList(page, totalPages).map((p, i) =>
              p === '…' ? (
                <li key={`gap-${i}`} className={styles.gap} aria-hidden="true">
                  …
                </li>
              ) : (
                <li key={p}>
                  <button
                    type="button"
                    className={`${styles.page} ${p === page ? styles.current : ''}`}
                    aria-current={p === page ? 'page' : undefined}
                    aria-label={`Page ${p}`}
                    onClick={() => p !== page && onPageChange(p)}
                  >
                    {p}
                  </button>
                </li>
              ),
            )}
          </ul>
        ) : (
          <span className={styles.info} aria-live="polite">
            Page {page}
          </span>
        )}
        <Button variant="secondary" className={styles.step} disabled={!canNext} onClick={() => onPageChange(page + 1)}>
          Next →
        </Button>
      </div>
      <label className={styles.size}>
        <span className="visually-hidden">Tasks per page</span>
        <Select
          options={PAGE_SIZE_OPTIONS}
          value={String(pageSize)}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
        />
      </label>
    </nav>
  )
}
