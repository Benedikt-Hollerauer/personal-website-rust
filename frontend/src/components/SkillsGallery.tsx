import { useState, useEffect } from 'react'
import { BackgroundCard } from '../components/BackgroundCard'
import styles from './SkillsGallery.module.css'
import { APP_LINKS } from '../config/links'

type ApiSkill = {
  id: number
  name: string
  icon_path: string
  link: string
  order: number
}

interface Skill {
  id: number
  label: string
  iconUrl: string
  iconText: string
  link: string
}

export function SkillsGallery() {
  const [skills, setSkills] = useState<Skill[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadSkills = async () => {
      try {
        const response = await fetch('/api/skills-public')
        if (!response.ok) throw new Error('Failed to load skills')
        const list = (await response.json()) as ApiSkill[]
        setSkills(list
          .filter((skill) => skill.name.trim())
          .sort((a, b) => a.order - b.order)
          .map((skill) => {
            const label = skill.name.trim()
            const words = label.split(/\s+/)
            const fallbackAbbr = words.length > 1
              ? words.slice(0, 2).map((w) => w[0].toUpperCase()).join('')
              : label.slice(0, 2).toUpperCase()
            return {
              id: skill.id,
              label,
              iconUrl: skill.icon_path.trim(),
              iconText: fallbackAbbr,
              link: skill.link.trim(),
            }
          }))
      } catch (error) {
        console.error('Failed to load skills:', error)
      } finally {
        setIsLoading(false)
      }
    }
    loadSkills()
  }, [])

  if (isLoading) {
    return (
      <section className={styles.skillsRow}>
        <div className={styles.loading}>
          <div className={styles.spinner} />
          Loading skills...
        </div>
      </section>
    )
  }

  if (skills.length === 0) {
    return (
      <section className={styles.skillsRow}>
        <div className={styles.emptySection}>
          <h3>Skills Coming Soon</h3>
          <p>I'm currently updating my skills section. Check back soon!</p>
        </div>
      </section>
    )
  }

  // Show only first 10 skills, rest as LinkedIn bubble
  const visibleSkills = skills.slice(0, 10)
  const extraSkills = Math.max(0, skills.length - visibleSkills.length)
  const MORE_SKILLS_LINK = APP_LINKS.linkedinSkills

  return (
    <section className={styles.skillsRow}>
      {visibleSkills.map((skill) => {
        const tile = (
          <BackgroundCard as="article" size="sm" className={styles.skillTile}>
            {skill.iconUrl ? (
              <img className={styles.skillIconImage} src={skill.iconUrl} alt={skill.label} />
            ) : (
              <span className={styles.skillFallbackIcon} aria-hidden="true">
                {skill.iconText}
              </span>
            )}
            <span className={`${styles.skillLabel}${skill.iconUrl ? ` ${styles.skillLabelHidden}` : ''}`}>{skill.label}</span>
          </BackgroundCard>
        )
        return (
          <div key={skill.id} className={styles.tooltipWrapper} data-tooltip={skill.label}>
            {skill.link ? (
              <a
                href={skill.link}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.skillTileClickable}
                aria-label={`${skill.label} — open in new tab`}
              >
                {tile}
              </a>
            ) : (
              tile
            )}
          </div>
        )
      })}
      <a
        href={MORE_SKILLS_LINK}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.skillTileClickable}
        aria-label={
          extraSkills > 0
            ? `${extraSkills} more skills available on LinkedIn`
            : 'See more skills on LinkedIn'
        }
      >
        <BackgroundCard as="span" size="sm" className={`${styles.skillTile} ${styles.moreSkills}`}>
          <span>+</span>
          <small>{extraSkills > 0 ? `${extraSkills} more` : 'more skills'}</small>
        </BackgroundCard>
      </a>
    </section>
  )
}
