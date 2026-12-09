import { Link } from 'react-router-dom'
import { EdgeArrowNav } from '../components/EdgeArrowNav'
import { RotatingText } from '../components/RotatingText'
import { ThemeToggle } from '../components/ThemeToggle'
import styles from './HomePage.module.css'

export function HomePage() {
  return (
    <main className={styles.homePage}>
      <title>Benedikt Hollerauer</title>
      <EdgeArrowNav />

      <div className={styles.themeToggleWrap}>
        <ThemeToggle />
      </div>

      <div className={styles.hero}>
        <div className={styles.availability}>
          <span className={styles.availabilityDot} />
          <span>Available for opportunities</span>
          <Link to="/contact" className={styles.availabilityCta}>Let's talk</Link>
        </div>

        <h1 className={styles.nameBlock}>
          <span className={styles.name}>Benedikt</span>{' '}
          <span className={styles.name}>Hollerauer</span>
        </h1>

        <p className={styles.role}>Software Engineer</p>

        <section className={styles.scramblePanel}>
          <p className={styles.scrambleLine}>
            <RotatingText />
          </p>
        </section>

        <div className={styles.actions}>
          <Link to="/projects" className={styles.btnPrimary}>View projects</Link>
          <Link to="/about" className={styles.btnSecondary}>About Me</Link>
        </div>
      </div>
    </main>
  )
}
