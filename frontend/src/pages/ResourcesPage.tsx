import { useEffect, useState } from 'react'
import { BackgroundCard } from '../components/BackgroundCard'
import { EdgeArrowButton } from '../components/EdgeArrowButton'
import { HOME_ICON } from '../components/EdgeArrowNav'
import { PageSectionLayout } from '../components/PageSectionLayout'
import { Direction } from '../types'
import styles from './ResourcesPage.module.css'

type ApiResource = {
  id: number
  title: string
  description: string
  resource_url: string
  original_filename: string | null
}

const isCv = (item: ApiResource) => /\bcv\b/i.test(item.title)

export function ResourcesPage() {
  const [resources, setResources] = useState<ApiResource[]>([])

  useEffect(() => {
    const abortController = new AbortController()

    fetch('/api/resources-public', { signal: abortController.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Failed to load resources')
        return response.json() as Promise<ApiResource[]>
      })
      .then((list) => {
        // CV first; the stable sort keeps the API order otherwise
        setResources(
          list
            .filter((item) => item.title.trim() && item.resource_url)
            .sort((a, b) => Number(isCv(b)) - Number(isCv(a))),
        )
      })
      .catch(() => setResources([]))

    return () => abortController.abort()
  }, [])

  return (
    <main className={styles.resourcesPage}>
      <title>Resources | Benedikt Hollerauer</title>
      <EdgeArrowButton
        to="/"
        ariaLabel="Return to homepage"
        label="Home"
        icon={HOME_ICON}
        direction={Direction.Bottom}
        asReturnButton
        className={styles.resourcesPageReturn}
      />

      <PageSectionLayout title="Resources" titlePosition="left" navRail="bottom" className={styles.resourcesLayout}>
        {resources.length > 0 && (
          <section className={styles.resourcesGrid}>
            {resources.map((item) => (
              <BackgroundCard
                key={item.id}
                as="article"
                size="md"
                className={`${styles.resourceCard} ${isCv(item) ? styles.resourceCardCv : ''}`}
              >
                <h2>{item.title}</h2>
                {item.description && <p>{item.description}</p>}
                <a
                  className={styles.downloadButton}
                  href={(() => {
                    const url = item.resource_url
                    if (!url.startsWith('/api/files/')) return url
                    // Use original upload filename if stored, otherwise fall back to title + extension
                    if (item.original_filename) {
                      return `${url}?name=${encodeURIComponent(item.original_filename)}`
                    }
                    const lastSegment = url.split('/').pop() || ''
                    const dot = lastSegment.lastIndexOf('.')
                    const ext = dot !== -1 ? lastSegment.substring(dot + 1) : ''
                    const downloadName = ext ? `${item.title}.${ext}` : item.title
                    return `${url}?name=${encodeURIComponent(downloadName)}`
                  })()}
                  download
                  rel="noreferrer"
                >
                  Download
                </a>
              </BackgroundCard>
            ))}
          </section>
        )}
      </PageSectionLayout>
    </main>
  )
}
