import type { ReactNode } from 'react'
import styles from './Table.module.css'

type TableProps = { caption: string; columns: string[]; children: ReactNode }

/** On narrow screens it scrolls sideways, with the first column (the row's name) kept in view. */
export function Table({ caption, columns, children }: TableProps) {
  return (
    <div className={styles.scroll} role="region" aria-label={caption} tabIndex={0}>
      <table className={styles.table}>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
