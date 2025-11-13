import { useEffect } from "react"
import { useNavigate } from "react-router-dom"

/**
 * Redirect component for legacy /recover-password URL
 * Supabase email templates may use this URL, so we redirect to /reset-password
 */
export function RecoverPassword() {
  const navigate = useNavigate()

  useEffect(() => {
    // Preserve hash fragment (contains recovery token)
    const hash = window.location.hash
    navigate(`/reset-password${hash}`, { replace: true })
  }, [navigate])

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p>Redirecting...</p>
    </div>
  )
}
