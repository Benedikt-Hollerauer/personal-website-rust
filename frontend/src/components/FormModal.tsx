import React, { useEffect, useId, useRef, useState } from 'react'
import styles from './FormModal.module.css'

export type FormFieldType = 'text' | 'textarea' | 'checkbox' | 'date' | 'url' | 'file' | 'number'

export type FormValue = string | number | boolean | File | null | undefined
export type FormValues = Record<string, FormValue>

export interface FormField {
  name: string
  label: string
  type: FormFieldType
  required?: boolean
  placeholder?: string
}

export interface FormModalProps {
  isOpen: boolean
  title: string
  fields: FormField[]
  onClose: () => void
  onSubmit: (data: FormValues) => Promise<void>
  submitLabel?: string
  initialData?: FormValues
  isSubmitting?: boolean
  /**
   * Optional additional content to render above the form fields (e.g. previews)
   */
  children?: React.ReactNode
}

// Mounted only while open, so every open starts fresh from initialData
export function FormModal(props: FormModalProps) {
  return props.isOpen ? <FormModalBody {...props} /> : null
}

function FormModalBody({
  title,
  fields,
  onClose,
  onSubmit,
  submitLabel = 'Save',
  initialData = {},
  isSubmitting = false,
  children,
}: FormModalProps) {
  const [formData, setFormData] = useState<FormValues>(initialData)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  // close() fires the dialog's close event (-> onClose) and returns focus to the opener
  const close = () => ref.current?.close()

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked
      setFormData(prev => ({ ...prev, [name]: checked }))
    } else if (type === 'file') {
      const files = (e.target as HTMLInputElement).files
      if (files && files.length > 0) {
        setFormData(prev => ({ ...prev, [name]: files[0] }))
      }
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
    
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate required fields (0 and false are values)
    const newErrors: Record<string, string> = {}
    fields.forEach(field => {
      const v = formData[field.name]
      if (field.required && (v == null || v === '')) {
        newErrors[field.name] = `${field.label} is required`
      }
    })

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    // Pass a copy: parents edit it, and a failed save keeps the form open for a retry
    await onSubmit({ ...formData })
  }

  return (
    <dialog
      ref={ref}
      className={styles.modal}
      aria-labelledby={titleId}
      onClose={onClose}
      // No closing while a save runs: closedby="none" (a cancel can't block a 2nd Esc), onCancel where closedby is unsupported
      onCancel={(e) => { if (isSubmitting) e.preventDefault() }}
      {...({ closedby: isSubmitting ? 'none' : 'any' } as Record<string, string>)}
    >
      <div className={styles.header}>
        <h1 id={titleId} className={styles.title}>{title}</h1>
        <button
          type="button"
          className={styles.closeButton}
          onClick={close}
          disabled={isSubmitting}
          aria-label="Close"
        >
          {'\u2715'}
        </button>
      </div>

      <form onSubmit={handleSubmit} autoComplete="off" data-bwignore="true" data-lpignore="true">
        <div className={styles.body}>
          {children}
          {fields.map(field => {
            const value = formData[field.name]
            return (
              <div key={field.name} className={styles.formGroup}>
                {field.type !== 'checkbox' && (
                  <label htmlFor={field.name} className={styles.label}>
                    {field.label}
                    {field.required && <span className={styles.required}> *</span>}
                  </label>
                )}

                {field.type === 'textarea' ? (
                  <textarea
                    id={field.name}
                    name={field.name}
                    value={String(value ?? '')}
                    onChange={handleChange}
                    data-bwignore="true"
                    data-lpignore="true"
                    spellCheck={false}
                    placeholder={field.placeholder}
                    className={styles.textarea}
                    disabled={isSubmitting}
                  />
                ) : field.type === 'checkbox' ? (
                  <div className={styles.checkboxContainer}>
                    <input
                      id={field.name}
                      type="checkbox"
                      name={field.name}
                      checked={value === true}
                      onChange={handleChange}
                      data-bwignore="true"
                      data-lpignore="true"
                      className={styles.checkbox}
                      disabled={isSubmitting}
                    />
                    <label htmlFor={field.name}>{field.label}</label>
                  </div>
                ) : field.type === 'file' ? (
                  <>
                    <input
                      id={field.name}
                      type="file"
                      name={field.name}
                      onChange={handleChange}
                      data-bwignore="true"
                      data-lpignore="true"
                      className={styles.input}
                      disabled={isSubmitting}
                    />
                    {value instanceof File && (
                      <div className={styles.fileInfo}>Selected file: {value.name}</div>
                    )}
                  </>
                ) : (
                  <input
                    id={field.name}
                    type={field.type}
                    name={field.name}
                    value={String(value ?? '')}
                    onChange={handleChange}
                    data-bwignore="true"
                    data-lpignore="true"
                    spellCheck={false}
                    placeholder={field.placeholder}
                    className={styles.input}
                    disabled={isSubmitting}
                  />
                )}

                {errors[field.name] && (
                  <div className={styles.error}>{errors[field.name]}</div>
                )}
              </div>
            )
          })}
        </div>

        <div className={styles.footer}>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonSecondary}`}
            onClick={close}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={`${styles.button} ${styles.buttonPrimary}`}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}
