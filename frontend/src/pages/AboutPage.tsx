import { useEffect, useRef, useState } from 'react'
import { BackgroundCard } from '../components/BackgroundCard'
import { SkillsGallery } from '../components/SkillsGallery'
import { EdgeArrowButton } from '../components/EdgeArrowButton'
import { HOME_ICON } from '../components/EdgeArrowNav'
import { PageSectionLayout } from '../components/PageSectionLayout'
import { Direction } from '../types'
import styles from './AboutPage.module.css'

type ApiAbout = {
  text: string
  paragraphs: string[]
}

type Testimonial = {
  id: number
  name: string
  role: string
  link: string | null
  content: string
  order: number
}

type TimelineItem = {
  id: number
  title: string
  description: string
  start_date: string
  order: number
  emoji: string | null
}

function normalizeExternalLink(value: string | null): string | undefined {
  const raw = value?.trim()
  if (!raw) {
    return undefined
  }

  if (/^https?:\/\//i.test(raw) || /^mailto:/i.test(raw)) {
    return raw
  }

  // Accept plain domains from the API and make them valid absolute links.
  return `https://${raw.replace(/^\/+/, '')}`
}

export function AboutPage() {
  const [aboutParagraphs, setAboutParagraphs] = useState<string[]>([])
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [workHistory, setWorkHistory] = useState<TimelineItem[]>([])
  const [timelineTrackTop, setTimelineTrackTop] = useState(0)
  const [timelineTrackHeight, setTimelineTrackHeight] = useState(0)
  const [activeTimelineIndices, setActiveTimelineIndices] = useState<Set<number>>(new Set())
  const timelineRef = useRef<HTMLDivElement | null>(null)
  const fillRef = useRef<HTMLDivElement | null>(null)
  const markerRefs = useRef<Array<HTMLDivElement | null>>([])

  useEffect(() => {
    const abortController = new AbortController()

    fetch('/api/about', { signal: abortController.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to load about text')
        }

        return response.json() as Promise<ApiAbout>
      })
      .then((payload) => {
        setAboutParagraphs(payload.paragraphs.filter(Boolean))
      })
      .catch(() => {
        setAboutParagraphs([])
      })

    return () => {
      abortController.abort()
    }
  }, [])

  useEffect(() => {
    const abortController = new AbortController()

    fetch('/api/work-history', { signal: abortController.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to load work history')
        }

        return response.json() as Promise<TimelineItem[]>
      })
      .then((list) => {
        setWorkHistory(
          list
            .filter((item) => item.title.trim() && item.description.trim())
            .sort((a, b) => a.order - b.order),
        )
      })
      .catch(() => setWorkHistory([]))

    return () => {
      abortController.abort()
    }
  }, [])

  // Timeline scroll-fill effect
  useEffect(() => {
    const timeline = timelineRef.current
    if (!timeline || workHistory.length === 0) return

    // Dynamically set bottom padding so last item can reach trigger point (mobile)
    const scrollContainer = timeline.closest<HTMLElement>('[data-page-content-scroll="true"]')
    const containerHeight = scrollContainer ? scrollContainer.clientHeight : window.innerHeight
    const minPadding = Math.max(0, containerHeight * (window.innerWidth <= 1100 ? 0.6 : 0.4))
    timeline.style.paddingBottom = `${minPadding}px`

    let rafId = 0

    const update = () => {
      rafId = 0
      const markers = markerRefs.current
      if (markers.length === 0) return

      const timelineRect = timeline.getBoundingClientRect()

      // Marker center positions relative to the timeline section top
      const centers: number[] = []
      for (const m of markers) {
        if (!m) continue
        const r = m.getBoundingClientRect()
        centers.push(r.top + r.height / 2 - timelineRect.top)
      }
      if (centers.length === 0) return

      const firstCenter = centers[0]
      const lastCenter = centers[centers.length - 1]

      // Position the track line from first marker to last marker
      setTimelineTrackTop(firstCenter)
      setTimelineTrackHeight(Math.max(0, lastCenter - firstCenter))

      // Trigger point: 60% down the visible area (slightly below center)
      let triggerY: number
      if (scrollContainer) {
        const containerRect = scrollContainer.getBoundingClientRect()
        triggerY = containerRect.top + containerRect.height * 0.6 - timelineRect.top
      } else {
        triggerY = window.innerHeight * 0.6 - timelineRect.top
      }

      // Fill from first marker downward, clamped to track length
      const fillHeight = Math.max(0, Math.min(lastCenter - firstCenter, triggerY - firstCenter))
      if (fillRef.current) {
        fillRef.current.style.height = `${fillHeight}px`
      }

      // Activate items whose marker center is at or above the fill point
      const nextActive = new Set<number>()
      for (let i = 0; i < centers.length; i++) {
        if (triggerY >= centers[i]) {
          nextActive.add(i)
        }
      }

      setActiveTimelineIndices((prev) => {
        if (prev.size === nextActive.size) {
          let same = true
          for (const idx of nextActive) {
            if (!prev.has(idx)) { same = false; break }
          }
          if (same) return prev
        }
        return nextActive
      })
    }

    const schedule = () => {
      if (rafId === 0) {
        rafId = requestAnimationFrame(update)
      }
    }

    // Initial calculation
    schedule()

    const target = scrollContainer ?? window
    target.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)

    return () => {
      target.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (rafId !== 0) cancelAnimationFrame(rafId)
    }
  }, [workHistory])

  useEffect(() => {
    const abortController = new AbortController()

    fetch('/api/testimonials-public', { signal: abortController.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to load testimonials')
        }

        return response.json() as Promise<Testimonial[]>
      })
      .then((list) => {
        setTestimonials(
          list
            .filter((item) => item.name.trim() && item.content.trim())
            .sort((a, b) => a.order - b.order),
        )
      })
      .catch(() => {
        setTestimonials([])
      })

    return () => {
      abortController.abort()
    }
  }, [])


  return (
    <main className={styles.aboutPage}>
      <title>About | Benedikt Hollerauer</title>
      <EdgeArrowButton
        to="/"
        ariaLabel="Return to homepage"
        label="Home"
        icon={HOME_ICON}
        direction={Direction.Right}
        asReturnButton
        className={styles.aboutPageReturn}
      />

      <PageSectionLayout title="About" titlePosition="top" navRail="right" className={styles.aboutLayout}>
        <div className={styles.aboutStack}>
          {/* About Text Section: Only render if there are active paragraphs */}
          {aboutParagraphs.length > 0 && (
            <BackgroundCard className={styles.aboutCard} size="lg">
              <div className={styles.aboutTextBlock}>
                {aboutParagraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </BackgroundCard>
          )}

          {/* Skills Section: Use SkillsGallery component */}
          <h2 className={styles.sectionHeading}>Skills</h2>
          <SkillsGallery />

          {/* Testimonials Section: Only render if there are active testimonials */}
          {testimonials.length > 0 && (
            <h2 className={styles.sectionHeading}>Testimonials</h2>
          )}

          {testimonials.length > 0 && (
            <section className={styles.testimonialsContainer}>
              <div className={styles.testimonialsGrid}>
                {testimonials.map((testimonial) => {
                  const link = normalizeExternalLink(testimonial.link)

                  return (
                    <BackgroundCard
                      key={testimonial.id}
                      as="article"
                      size="md"
                      className={styles.testimonialCard}
                    >
                      <div className={styles.testimonialIdentity}>
                        <h3>
                          {link ? (
                            <a
                              href={link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.testimonialLink}
                            >
                              {testimonial.name}
                            </a>
                          ) : (
                            testimonial.name
                          )}
                        </h3>
                        <p>{testimonial.role}</p>
                      </div>
                      <p className={styles.testimonialText}>{testimonial.content}</p>
                    </BackgroundCard>
                  )
                })}
              </div>
            </section>
          )}

          {/* Timeline Section: Only render if there are active work history items */}
          {workHistory.length > 0 && (
            <h2 className={styles.sectionHeading}>Work history</h2>
          )}

          {workHistory.length > 0 && (
            <section
              ref={timelineRef}
              className={styles.timelineSection}
            >
              {/* Vertical line track & fill */}
              <div
                className={styles.timelineTrack}
                aria-hidden="true"
                style={{ top: `${timelineTrackTop}px`, height: `${timelineTrackHeight}px` }}
              >
                <div className={styles.timelineTrackBase} />
                <div
                  ref={fillRef}
                  className={styles.timelineTrackFill}
                />
              </div>

              {/* Timeline items */}
              {workHistory.map((item, index) => {
                const isLeft = index % 2 === 0
                const title = (
                  <>
                    {item.emoji && <span className="emoji" aria-hidden="true">{item.emoji}</span>}{' '}
                    {item.title}
                  </>
                )

                return (
                  <div key={item.id} className={styles.timelineItem}>
                    {/* Marker (year dot) */}
                    <div className={styles.timelineMarker}>
                      <div
                        ref={(el) => { markerRefs.current[index] = el }}
                        className={`${styles.timelineYearDot} ${activeTimelineIndices.has(index) ? styles.timelineYearDotActive : ''}`}
                      >
                        {item.start_date.slice(0, 4)}
                      </div>
                    </div>

                    {/* Card */}
                    <div className={`${styles.timelineCardWrap} ${isLeft ? styles.timelineCardLeft : styles.timelineCardRight}`}>
                      <BackgroundCard as="div" size="md" className={styles.timelineCard}>
                        <div className={styles.timelineCardTitle}>{title}</div>
                        <p className={styles.timelineCardText}>{item.description}</p>
                      </BackgroundCard>
                    </div>

                    {/* Role label */}
                    <div className={`${styles.timelineRoleLabel} ${isLeft ? styles.timelineRoleLabelRight : styles.timelineRoleLabelLeft}`}>
                      {title}
                    </div>
                  </div>
                )
              })}
            </section>
          )}
        </div>
      </PageSectionLayout>
    </main>
  )
}
