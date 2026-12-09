import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { APP_LINKS } from '../config/links'
import styles from './ProjectCardSlider.module.css'

export type ProjectCard = {
  id: string
  title: string
  summary: string
  keyPoints: string[]
  location: string | null
  link: string | null
  startDate: string | null
  endDate: string | null
}

type ProjectCardSliderProps = {
  projects: ProjectCard[]
}

type SlideDirection = 1 | -1

const GITHUB_PROFILE_URL = APP_LINKS.githubProfile

const slideVariants = {
  enter: (direction: SlideDirection) => ({
    x: direction > 0 ? 70 : -70,
    opacity: 0,
    scale: 0.98,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: SlideDirection) => ({
    x: direction > 0 ? -70 : 70,
    opacity: 0,
    scale: 0.98,
  }),
}

export function ProjectCardSlider({ projects }: ProjectCardSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [slideDirection, setSlideDirection] = useState<SlideDirection>(1)
  const isLockedRef = useRef(false)
  const sliderRef = useRef<HTMLElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const cardContentRef = useRef<HTMLDivElement>(null)
  const touchStartXRef = useRef(0)

  // The last slide is the GitHub card
  const totalItems = projects.length + 1
  const isGithubCard = activeIndex === projects.length
  const activeProject = projects[activeIndex]

  const moveBy = useCallback((step: SlideDirection) => {
    if (totalItems <= 1 || isLockedRef.current) {
      return
    }

    isLockedRef.current = true
    // The focused card is about to unmount: keep focus (and the arrow keys) in the slider
    if (viewportRef.current?.contains(document.activeElement)) sliderRef.current?.focus()
    setSlideDirection(step)
    setActiveIndex((current) => {
      const nextIndex = (current + step + totalItems) % totalItems
      return nextIndex
    })

    window.setTimeout(() => {
      isLockedRef.current = false
    }, 360)
  }, [totalItems])

  useEffect(() => {
    const slider = sliderRef.current
    if (!slider) return

    const handleWheel = (event: WheelEvent) => {
      // Let the card content scroll until it reaches its top or bottom edge
      const el = cardContentRef.current
      if (el?.contains(event.target as Node) && (event.deltaY > 0 ? el.scrollHeight - el.scrollTop - el.clientHeight > 1 : el.scrollTop > 0)) return
      if (Math.abs(event.deltaY) < 8) {
        return
      }
      event.preventDefault()
      moveBy(event.deltaY > 0 ? 1 : -1)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        moveBy(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        moveBy(1)
      }
    }

    const handleTouchStart = (event: TouchEvent) => {
      touchStartXRef.current = event.touches[0].clientX
    }

    const handleTouchEnd = (event: TouchEvent) => {
      const touchEndX = event.changedTouches[0].clientX
      const diffX = touchStartXRef.current - touchEndX
      const minSwipeDistance = 40

      if (Math.abs(diffX) > minSwipeDistance) {
        moveBy(diffX > 0 ? 1 : -1)
      }
    }

    slider.addEventListener('wheel', handleWheel, { passive: false })
    slider.addEventListener('touchstart', handleTouchStart, { passive: true })
    slider.addEventListener('touchend', handleTouchEnd, { passive: true })
    slider.addEventListener('keydown', handleKeyDown)
    return () => {
      slider.removeEventListener('wheel', handleWheel)
      slider.removeEventListener('touchstart', handleTouchStart)
      slider.removeEventListener('touchend', handleTouchEnd)
      slider.removeEventListener('keydown', handleKeyDown)
    }
  }, [moveBy])

  return (
    <section className={styles.sliderShell} ref={sliderRef} aria-label="Project slider" tabIndex={-1}>
      <div className={styles.sliderViewport} ref={viewportRef}>
        <AnimatePresence mode="wait" custom={slideDirection} initial={false}>
          {isGithubCard ? (
            <motion.article
              key="github-card"
              className={styles.githubCard}
              custom={slideDirection}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className={styles.githubCardContent}>
                <h2>More Projects</h2>
                <p className={styles.githubCardText}>
                  Check out more projects on my{' '}
                  <a href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer" className={styles.githubLink}>
                    GitHub
                  </a>
                </p>
              </div>
            </motion.article>
          ) : (
            <motion.article
              key={activeProject.id}
              className={styles.projectCard}
              custom={slideDirection}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <div
                className={styles.projectCardContent}
                ref={cardContentRef}
                tabIndex={0}
              >
                <header className={styles.header}>
                  <h2 className={styles.title}>{activeProject.title}</h2>
                  <div className={styles.meta}>
                    {activeProject.location && <span>{activeProject.location}</span>}
                    {/* Date-only strings parse as UTC midnight, so they are formatted in UTC */}
                    {(activeProject.startDate || activeProject.endDate) && (
                      <span>
                        {activeProject.startDate ? new Date(activeProject.startDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' }) : ''}
                        {activeProject.startDate && activeProject.endDate ? ' - ' : ''}
                        {activeProject.endDate ? new Date(activeProject.endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' }) : ''}
                      </span>
                    )}
                  </div>
                </header>

                {activeProject.summary && (
                  <div className={styles.summary}>
                    {activeProject.summary}
                  </div>
                )}

                {activeProject.keyPoints.length > 0 && (
                  <div className={styles.keyPoints}>
                    <h3>Key points</h3>
                    <ul>
                      {activeProject.keyPoints.map((point, idx) => (
                        <li key={idx}>{point}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeProject.link && (
                  <div className={styles.linkRow}>
                    <a
                      href={activeProject.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.githubLink}
                    >
                      Check it out here
                    </a>
                  </div>
                )}
              </div>
            </motion.article>
          )}
        </AnimatePresence>
      </div>

      <div className={styles.sliderControls}>
        <button
          className={styles.sliderButton}
          onClick={() => moveBy(-1)}
          aria-label="Previous project"
          title="Previous (← Key)"
          disabled={totalItems <= 1}
        >
          ←
        </button>
        <p className={styles.sliderCounter} role="status">
          {activeIndex + 1} / {totalItems}
        </p>
        <button
          className={styles.sliderButton}
          onClick={() => moveBy(1)}
          aria-label="Next project"
          title="Next (→ Key)"
          disabled={totalItems <= 1}
        >
          →
        </button>
      </div>
    </section>
  )
}
