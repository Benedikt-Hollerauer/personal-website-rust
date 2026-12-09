import { useEffect, useState } from 'react'
import { EdgeArrowButton } from '../components/EdgeArrowButton'
import { HOME_ICON } from '../components/EdgeArrowNav'
import { PageSectionLayout } from '../components/PageSectionLayout'
import { ProjectCardSlider, type ProjectCard } from '../components/ProjectCardSlider'
import { Direction } from '../types'
import { keyPointList } from '../utils/api'
import styles from './ProjectsPage.module.css'

type ApiProject = {
  id: number
  title: string | null
  description: string | null
  link: string | null
  location: string | null
  key_points: Record<string, string> | null
  start_date: string | null
  end_date: string | null
}

function normalizeProject(project: ApiProject): ProjectCard {
  return {
    id: String(project.id),
    title: project.title ?? '',
    summary: project.description ?? '',
    keyPoints: keyPointList(project.key_points),
    location: project.location,
    link: project.link,
    startDate: project.start_date,
    endDate: project.end_date,
  }
}

export function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectCard[]>([])

  useEffect(() => {
    const abortController = new AbortController()

    fetch('/api/projects-public', { signal: abortController.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to load projects')
        }

        return response.json() as Promise<ApiProject[]>
      })
      .then((list) => {
        setProjects(list.map(normalizeProject).filter((project) => project.title.trim()))
      })
      .catch(() => {
        // Empty array when backend is not ready (shows only GitHub card)
        setProjects([])
      })

    return () => {
      abortController.abort()
    }
  }, [])

  return (
    <main className={styles.projectsPage}>
      <title>Projects | Benedikt Hollerauer</title>
      <EdgeArrowButton
        to="/"
        ariaLabel="Return to homepage"
        label="Home"
        icon={HOME_ICON}
        direction={Direction.Left}
        asReturnButton
        className={styles.projectsPageReturn}
      />

      <PageSectionLayout title="Projects" titlePosition="top" navRail="left" className={styles.projectsLayout}>
        <section className={styles.projectsContent}>
          <ProjectCardSlider projects={projects} />
        </section>
      </PageSectionLayout>
    </main>
  )
}
