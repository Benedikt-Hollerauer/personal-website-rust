import { AnimatePresence, motion } from 'framer-motion'
import { lazy, Suspense, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ParticleBackground } from './components/ParticleBackground'
import styles from './App.module.css'
import { HomePage } from './pages/HomePage'
import { AboutPage } from './pages/AboutPage'
import { ContactPage } from './pages/ContactPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { ResourcesPage } from './pages/ResourcesPage'
import { ProtectedRoute } from './components/ProtectedRoute'

const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })))
const AdminProjectsPage = lazy(() => import('./pages/AdminProjectsPage').then((m) => ({ default: m.AdminProjectsPage })))
const AboutTextsAdminPage = lazy(() => import('./pages/AboutTextsAdminPage').then((m) => ({ default: m.AboutTextsAdminPage })))
const SkillsAdminPage = lazy(() => import('./pages/SkillsAdminPage').then((m) => ({ default: m.SkillsAdminPage })))
const TimelineAdminPage = lazy(() => import('./pages/TimelineAdminPage').then((m) => ({ default: m.TimelineAdminPage })))
const ResourcesAdminPage = lazy(() => import('./pages/ResourcesAdminPage').then((m) => ({ default: m.ResourcesAdminPage })))
const TestimonialsAdminPage = lazy(() => import('./pages/TestimonialsAdminPage').then((m) => ({ default: m.TestimonialsAdminPage })))

type CanvasPoint = {
  x: number
  y: number
}

type TransitionDirection = {
  x: number
  y: number
}

const pageVariants = {
  enter: ({ x, y }: TransitionDirection) => ({
    x: `${x * 100}%`,
    y: `${y * 100}%`,
  }),
  center: {
    x: '0%',
    y: '0%',
  },
  exit: ({ x, y }: TransitionDirection) => ({
    x: `${x * -100}%`,
    y: `${y * -100}%`,
  }),
}

const ROUTE_POINTS: Record<string, CanvasPoint> = {
  '/': { x: 0, y: 0 },
  '/about': { x: -1, y: 0 },
  '/resources': { x: 0, y: -1 },
  '/projects': { x: 1, y: 0 },
  '/contact': { x: 0, y: 1 },
}

function getDirection(fromPath: string, toPath: string): TransitionDirection {
  const from = ROUTE_POINTS[fromPath]
  const to = ROUTE_POINTS[toPath]

  if (!from || !to) {
    return { x: 0, y: 0 }
  }

  return {
    x: to.x - from.x,
    y: to.y - from.y,
  }
}

function App() {
  const location = useLocation()
  const [previousPath, setPreviousPath] = useState(location.pathname)
  const [direction, setDirection] = useState<TransitionDirection>({ x: 0, y: 0 })

  // Derive the slide direction from the previous path while rendering the new one
  if (location.pathname !== previousPath) {
    setPreviousPath(location.pathname)
    setDirection(getDirection(previousPath, location.pathname))
  }

  // Check if current route is admin or login (no canvas transitions)
  const isAdminRoute =
    location.pathname === '/login' || location.pathname.startsWith('/admin')

  // Admin routes bypass canvas transition system
  if (isAdminRoute) {
    return (
      <Suspense fallback={null}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/admin/projects" element={<AdminProjectsPage />} />
            <Route path="/admin/about-texts" element={<AboutTextsAdminPage />} />
            <Route path="/admin/skills" element={<SkillsAdminPage />} />
            <Route path="/admin/timeline" element={<TimelineAdminPage />} />
            <Route path="/admin/resources" element={<ResourcesAdminPage />} />
            <Route path="/admin/testimonials" element={<TestimonialsAdminPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </Suspense>
    )
  }

  return (
    <div className={styles.appCanvas}>
      <ParticleBackground />
      <AnimatePresence mode="sync" initial={false} custom={direction}>
        <motion.div
          key={location.pathname}
          className={styles.pageShell}
          custom={direction}
          variants={pageVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route
              path="/projects"
              element={<ProjectsPage />}
            />
            <Route
              path="/contact"
              element={<ContactPage />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

export default App
