import { useState, useEffect } from 'react'
import { fetchAuthenticated, keyPointList, saveOrder } from '../utils/api'
import { FormModal, type FormField, type FormValues } from '../components/FormModal'
import { AdminGrid, type GridColumn, type GridAction } from '../components/AdminGrid'
import { AdminLayout } from '../components/AdminLayout'

type Project = {
  id: number
  title: string | null
  description: string | null
  link: string | null
  location: string | null
  key_points: Record<string, string> | null
  start_date: string | null
  end_date: string | null
  active: boolean
  order: number
}

export function AdminProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    loadProjects()
  }, [])

  const loadProjects = async () => {
    try {
      setIsLoading(true)
      const response = await fetchAuthenticated('/api/projects')
      if (!response.ok) throw new Error('Failed to load projects')
      const data = await response.json()
      setProjects(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Failed to load projects:', error)
      alert('Failed to load projects')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddProject = () => {
    setEditingProject(null)
    setIsModalOpen(true)
  }

  const handleEditProject = (project: Project) => {
    setEditingProject(project)
    setIsModalOpen(true)
  }

  const handleDeleteProject = async (project: Project) => {
    if (confirm(`Are you sure you want to delete "${project.title || 'this project'}"?`)) {
      try {
        const response = await fetchAuthenticated(`/api/projects/${project.id}`, {
          method: 'DELETE',
        })
        if (!response.ok) throw new Error('Failed to delete project')
        await loadProjects()
      } catch (error) {
        console.error('Failed to delete project:', error)
        alert('Failed to delete project')
      }
    }
  }

  const handleReorder = (reorderedItems: Project[]) => {
    setProjects(reorderedItems)
    saveOrder('/api/projects', reorderedItems).catch(loadProjects)
  }

  const handleToggleActive = async (project: Project) => {
    try {
      const response = await fetchAuthenticated(`/api/projects/${project.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !project.active }),
      })
      if (!response.ok) throw new Error('Failed to update project')
      await loadProjects()
    } catch (error) {
      console.error('Failed to toggle project:', error)
      alert('Failed to toggle project')
    }
  }

  const handleSubmitForm = async (data: FormValues) => {
    setIsSubmitting(true)
    try {
      const url = editingProject ? `/api/projects/${editingProject.id}` : '/api/projects'
      const method = editingProject ? 'PATCH' : 'POST'

      // one key point per line -> { point_1: ..., point_2: ... }
      const points = String(data.key_points ?? '').split('\n').map((p) => p.trim()).filter(Boolean)

      // '' (not undefined) so a cleared field overwrites the stored value
      const normalizedData = {
        title: data.title,
        description: data.description ?? '',
        link: data.link ?? '',
        location: data.location ?? '',
        start_date: data.start_date ?? '',
        end_date: data.end_date ?? '',
        key_points: Object.fromEntries(points.map((point, i) => [`point_${i + 1}`, point])),
      }

      const response = await fetchAuthenticated(url, {
        method,
        body: JSON.stringify(normalizedData),
      })

      if (!response.ok) throw new Error(`Failed to ${editingProject ? 'update' : 'create'} project`)
      await loadProjects()
      setIsModalOpen(false)
    } catch (error) {
      console.error('Form submission error:', error)
      alert(`Failed to ${editingProject ? 'update' : 'create'} project`)
    } finally {
      setIsSubmitting(false)
    }
  }

  const formFields: FormField[] = [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'link', label: 'Link', type: 'url', placeholder: 'https://example.com' },
    { name: 'location', label: 'Location', type: 'text' },
    { name: 'start_date', label: 'Start Date', type: 'date' },
    { name: 'end_date', label: 'End Date', type: 'date' },
    { name: 'key_points', label: 'Key Points (one per line)', type: 'textarea' },
  ]

  const columns: GridColumn<Project>[] = [
    { key: 'title', label: 'Title' },
    { key: 'location', label: 'Location' },
    {
      key: 'start_date',
      label: 'Dates',
      render: (project) => project.start_date ? `${project.start_date} - ${project.end_date ?? 'Present'}` : '',
    },
  ]

  const actions: GridAction<Project>[] = [
    { label: 'Edit', variant: 'edit', onClick: handleEditProject },
    { label: 'Toggle', variant: 'toggle', onClick: handleToggleActive },
    { label: 'Delete', variant: 'delete', onClick: handleDeleteProject },
  ]

  return (
    <AdminLayout pageTitle="Projects" onAddClick={handleAddProject} addButtonLabel="+ Add Project">
      <AdminGrid
        columns={columns}
        data={projects}
        actions={actions}
        isLoading={isLoading}
        onReorder={handleReorder}
      />

      <FormModal
        isOpen={isModalOpen}
        title={editingProject ? 'Edit Project' : 'Add New Project'}
        fields={formFields}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmitForm}
        initialData={
          editingProject
            ? { ...editingProject, key_points: keyPointList(editingProject.key_points).join('\n') }
            : {}
        }
        isSubmitting={isSubmitting}
        submitLabel={editingProject ? 'Update' : 'Create'}
      />
    </AdminLayout>
  )
}
