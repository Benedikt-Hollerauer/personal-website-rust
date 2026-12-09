import { Link } from 'react-router-dom'
import { Direction } from '../types'
import styles from './EdgeArrowButton.module.css'

type EdgeArrowButtonProps = {
  to: string
  ariaLabel: string
  label: string
  icon: React.ReactNode
  direction: Direction
  className?: string
  asReturnButton?: boolean
}

const DIRECTION_ARROWS: Record<Direction, React.ReactNode> = {
  [Direction.Top]: (
    <svg viewBox="0 0 24 24" width="2.4rem" height="2.4rem" fill="none" stroke="currentColor" strokeWidth="1.5">
      <polyline points="5 12 12 5 19 12" />
    </svg>
  ),
  [Direction.Right]: (
    <svg viewBox="0 0 24 24" width="2.4rem" height="2.4rem" fill="none" stroke="currentColor" strokeWidth="1.5">
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  [Direction.Bottom]: (
    <svg viewBox="0 0 24 24" width="2.4rem" height="2.4rem" fill="none" stroke="currentColor" strokeWidth="1.5">
      <polyline points="19 12 12 19 5 12" />
    </svg>
  ),
  [Direction.Left]: (
    <svg viewBox="0 0 24 24" width="2.4rem" height="2.4rem" fill="none" stroke="currentColor" strokeWidth="1.5">
      <polyline points="12 19 5 12 12 5" />
    </svg>
  ),
}

const DIRECTION_CLASS: Record<Direction, string> = {
  [Direction.Top]: styles.edgeArrowTop,
  [Direction.Right]: styles.edgeArrowRight,
  [Direction.Bottom]: styles.edgeArrowBottom,
  [Direction.Left]: styles.edgeArrowLeft,
}

const DIRECTION_LABEL_CLASS: Record<Direction, string> = {
  [Direction.Top]: styles.edgeArrowLabelTop,
  [Direction.Right]: styles.edgeArrowLabelRight,
  [Direction.Bottom]: styles.edgeArrowLabelBottom,
  [Direction.Left]: styles.edgeArrowLabelLeft,
}

export function EdgeArrowButton({
  to,
  ariaLabel,
  label,
  icon,
  direction,
  className,
  asReturnButton,
}: EdgeArrowButtonProps) {
  const composedClassName = [
    styles.edgeArrow,
    DIRECTION_CLASS[direction],
    asReturnButton && styles.returnBtn,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Link
      to={to}
      className={composedClassName}
      aria-label={ariaLabel}
    >
      <span className={styles.edgeArrowContent} aria-hidden="true" data-edge-content>
        <span className={styles.edgeArrowArrow} data-edge-arrow>{DIRECTION_ARROWS[direction]}</span>
        <span className={styles.edgeArrowIcon} data-edge-icon>{icon}</span>
      </span>
      <span
        className={`${styles.edgeArrowLabel} ${DIRECTION_LABEL_CLASS[direction]}`}
        aria-hidden="true"
        data-edge-label
      >
        {label}
      </span>
    </Link>
  )
}
