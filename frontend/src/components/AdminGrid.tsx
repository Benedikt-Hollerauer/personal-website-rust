import React, { useState } from 'react'
import styles from './AdminGrid.module.css'

export interface GridColumn<T> {
  key: keyof T & string
  label: string
  render?: (item: T) => React.ReactNode
}

export interface GridAction<T> {
  label: string
  onClick: (item: T) => void
  variant?: 'edit' | 'delete' | 'toggle'
}

export interface AdminGridProps<T> {
  columns: GridColumn<T>[]
  data: T[]
  actions: GridAction<T>[]
  isLoading?: boolean
  onReorder?: (items: T[]) => void
}

export function AdminGrid<T extends { id: number }>({
  columns,
  data,
  actions,
  isLoading = false,
  onReorder,
}: AdminGridProps<T>) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDragIndex(index)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (dragOverIndex !== index) setDragOverIndex(index)
  }

  const handleDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (dragIndex === null || dragIndex === index) {
      setDragIndex(null)
      setDragOverIndex(null)
      return
    }
    const newItems = [...data]
    const [removed] = newItems.splice(dragIndex, 1)
    newItems.splice(index, 0, removed)
    onReorder?.(newItems)
    setDragIndex(null)
    setDragOverIndex(null)
  }

  const handleDragEnd = () => {
    setDragIndex(null)
    setDragOverIndex(null)
  }

  const cell = (column: GridColumn<T>, item: T) =>
    column.render ? column.render(item) : String(item[column.key] ?? '')

  if (isLoading) {
    return (
      <div className={styles.loadingState}>
        <div className={styles.spinner} />
      </div>
    )
  }

  if (data.length === 0) {
    return <p className={styles.emptyState}>Nothing here yet.</p>
  }

  return (
    <div className={styles.cardsGrid}>
      {data.map((item, index) => {
        const primaryColumn = columns[0]
        const secondaryColumns = columns.slice(1)

        const isDragging = dragIndex === index
        const isDragOver = dragOverIndex === index && dragIndex !== index

        return (
          <article
            key={item.id}
            draggable={!!onReorder}
            onDragStart={onReorder ? (e) => handleDragStart(e, index) : undefined}
            onDragOver={onReorder ? (e) => handleDragOver(e, index) : undefined}
            onDrop={onReorder ? (e) => handleDrop(e, index) : undefined}
            onDragEnd={onReorder ? handleDragEnd : undefined}
            className={[
              styles.card,
              'active' in item && item.active === false ? styles.inactive : '',
              isDragging ? styles.dragging : '',
              isDragOver ? styles.dragOver : '',
            ].filter(Boolean).join(' ')}
          >
            <div className={styles.cardHeader}>
              {onReorder && (
                <span className={styles.dragHandle} title="Drag to reorder">⋮⋮</span>
              )}
              <div className={styles.primaryBlock}>
                <h3 className={styles.cardTitle}>{cell(primaryColumn, item) || 'Untitled'}</h3>
              </div>
              {'active' in item && typeof item.active === 'boolean' && (
                <span className={`${styles.badge} ${item.active ? styles.activeBadge : styles.inactiveBadge}`}>
                  {item.active ? 'Active' : 'Inactive'}
                </span>
              )}
            </div>

            {secondaryColumns.length > 0 && (
              <div className={styles.cardContent}>
                <div className={styles.metadata}>
                  {secondaryColumns.map((column) => (
                    <div key={column.key} className={styles.metaItem}>
                      <span className={styles.metaLabel}>{column.label}:</span>
                      <div className={styles.metaValue}>{cell(column, item) || '—'}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.cardActions}>
              {actions.map((action, actionIndex) => {
                const buttonClass =
                  action.variant === 'delete'
                    ? styles.buttonDelete
                    : action.variant === 'edit'
                      ? styles.buttonEdit
                      : ''

                return (
                  <button
                    key={actionIndex}
                    className={`${styles.button} ${buttonClass}`}
                    onClick={() => action.onClick(item)}
                    title={action.label}
                  >
                    {action.variant === 'toggle' && 'active' in item && typeof item.active === 'boolean'
                      ? item.active
                        ? 'Deactivate'
                        : 'Activate'
                      : action.label}
                  </button>
                )
              })}
            </div>
          </article>
        )
      })}
    </div>
  )
}
