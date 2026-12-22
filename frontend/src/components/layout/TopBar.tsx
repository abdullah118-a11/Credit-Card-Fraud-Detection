import { Menu, X } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import { Link, NavLink } from 'react-router'
import { BackendStatus } from './BackendStatus'
import { Logo } from './Logo'
import { NAV_ITEMS, PROJECT_SHORT_NAME } from './navItems'
import styles from './TopBar.module.css'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? `${styles.link} ${styles.active}` : styles.link

export function TopBar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const close = () => setMenuOpen(false)

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && menuOpen) close()
  }

  return (
    <header className={styles.wrap} onKeyDown={onKeyDown}>
      <div className={styles.bar}>
        <Link
          to="/"
          className={styles.brand}
          onClick={close}
          aria-label={`${PROJECT_SHORT_NAME}, home`}
        >
          <Logo />
          <span className={styles.name}>{PROJECT_SHORT_NAME}</span>
        </Link>

        <nav className={styles.nav} aria-label="Main">
          <ul className={styles.pill}>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} className={linkClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.right}>
          <BackendStatus />
          <button
            type="button"
            className={styles.menuButton}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            <span>Menu</span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-menu" className={styles.mobileMenu} aria-label="Main menu">
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} className={linkClass} onClick={close}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
