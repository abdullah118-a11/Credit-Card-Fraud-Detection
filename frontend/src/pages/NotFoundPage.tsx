import { Link } from 'react-router'
import { PageHeader } from '../components/layout/PageHeader'
import styles from './NotFoundPage.module.css'

export default function NotFoundPage() {
  return (
    <PageHeader
      title="Page not found"
      subtitle="The address you opened does not match any page on this site."
      action={
        <Link to="/" className={styles.homeLink}>
          Go to Home
        </Link>
      }
    />
  )
}
