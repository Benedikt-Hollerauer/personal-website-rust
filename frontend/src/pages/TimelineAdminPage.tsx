import { useState, useEffect } from 'react'
import { fetchAuthenticated, saveOrder } from '../utils/api'
import { FormModal, type FormField, type FormValues } from '../components/FormModal'
import { AdminGrid, type GridColumn, type GridAction } from '../components/AdminGrid'
import { AdminLayout } from '../components/AdminLayout'

type Timeline = {
  id: number
  title: string
  description: string
  start_date: string
  end_date: string | null
  order: number
  emoji: string | null
  created_at: string
  updated_at: string
}

export function TimelineAdminPage() {
  const [timelines, setTimelines] = useState<Timeline[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingTimeline, setEditingTimeline] = useState<Timeline | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    loadTimelines()
  }, [])

  const loadTimelines = async () => {
    try {
      setIsLoading(true)
      const response = await fetchAuthenticated('/api/timeline')
      if (!response.ok) throw new Error('Failed to load timelines')
      const data = await response.json()
      setTimelines(Array.isArray(data) ? data.sort((a, b) => Number(a.order) - Number(b.order)) : [])
    } catch (error) {
      console.error('Failed to load timelines:', error)
      alert('Failed to load timelines')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddTimeline = () => {
    setEditingTimeline(null)
    setIsModalOpen(true)
  }

  const handleEditTimeline = (timeline: Timeline) => {
    setEditingTimeline(timeline)
    setIsModalOpen(true)
  }

  const handleDeleteTimeline = async (timeline: Timeline) => {
    if (confirm('Are you sure you want to delete this timeline entry?')) {
      try {
        const response = await fetchAuthenticated(`/api/timeline/${timeline.id}`, {
          method: 'DELETE',
        })
        if (!response.ok) throw new Error('Failed to delete timeline')
        await loadTimelines()
      } catch (error) {
        console.error('Failed to delete timeline:', error)
        alert('Failed to delete timeline')
      }
    }
  }

  const handleReorder = (reorderedItems: Timeline[]) => {
    setTimelines(reorderedItems)
    saveOrder('/api/timeline', reorderedItems).catch(loadTimelines)
  }

  const handleSubmitForm = async (data: FormValues) => {
    setIsSubmitting(true)
    try {
      const url = editingTimeline ? `/api/timeline/${editingTimeline.id}` : '/api/timeline'
      const method = editingTimeline ? 'PATCH' : 'POST'

      const normalizedData = {
        ...data,
        order: Number(data.order) || 0,
        emoji: data.emoji ?? '',
      }

      const response = await fetchAuthenticated(url, {
        method,
        body: JSON.stringify(normalizedData),
      })

      if (!response.ok) throw new Error(`Failed to ${editingTimeline ? 'update' : 'create'} timeline`)
      await loadTimelines()
      setIsModalOpen(false)
    } catch (error) {
      console.error('Form submission error:', error)
      alert(`Failed to ${editingTimeline ? 'update' : 'create'} timeline`)
    } finally {
      setIsSubmitting(false)
    }
  }

  const formFields: FormField[] = [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'description', label: 'Description', type: 'textarea', required: true },
    { name: 'start_date', label: 'Start Date', type: 'date', required: true },
    { name: 'end_date', label: 'End Date', type: 'date', required: false },
    { name: 'order', label: 'Order', type: 'number', required: true },
    { name: 'emoji', label: 'Emoji', type: 'text', required: false, placeholder: 'Optional emoji' },
  ]

  const columns: GridColumn<Timeline>[] = [
    { key: 'title', label: 'Title' },
    { key: 'emoji', label: 'Emoji' },
    {
      key: 'start_date',
      label: 'Period',
      render: (row) => {
        // date-only strings parse as UTC midnight; format in UTC so they don't shift a day
        const format = (date: string) => new Date(date).toLocaleDateString(undefined, { timeZone: 'UTC' })
        return `${format(row.start_date)} - ${row.end_date ? format(row.end_date) : 'Present'}`
      },
    },
    { key: 'order', label: 'Order' },
  ]

  const actions: GridAction<Timeline>[] = [
    { label: 'Edit', variant: 'edit', onClick: handleEditTimeline },
    { label: 'Delete', variant: 'delete', onClick: handleDeleteTimeline },
  ]

  return (
    <AdminLayout pageTitle="Timeline" onAddClick={handleAddTimeline} addButtonLabel="+ Add Entry">
      <AdminGrid
        columns={columns}
        data={timelines}
        actions={actions}
        isLoading={isLoading}
        onReorder={handleReorder}
      />

      <FormModal
        isOpen={isModalOpen}
        title={editingTimeline ? 'Edit Timeline Entry' : 'Add New Timeline Entry'}
        fields={formFields}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmitForm}
        isSubmitting={isSubmitting}
        initialData={editingTimeline || {}}
      />
    </AdminLayout>
  )
}
