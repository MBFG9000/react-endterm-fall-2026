import styles from './Card.module.css'

/** White box with border + shadow. `as` lets it be a <section>, <li>, <article>... */
export default function Card({ as: Tag = 'div', className = '', children, ...rest }) {
  return (
    <Tag className={`${styles.card} ${className}`} {...rest}>
      {children}
    </Tag>
  )
}
