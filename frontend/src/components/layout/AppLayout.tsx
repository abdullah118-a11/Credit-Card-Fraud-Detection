import { MotionConfig, motion } from 'motion/react'
import { Outlet, useLocation } from 'react-router'
import styles from './AppLayout.module.css'
import { TopBar } from './TopBar'

/** The one layout used by every page. Each page fades in gently when it opens. */
export function AppLayout() {
  const { pathname } = useLocation()
  return (
    // "user": people who ask their system for reduced motion get no movement.
    <MotionConfig reducedMotion="user">
      <div className={styles.shell}>
        <TopBar />
        <main className={styles.main}>
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  )
}
