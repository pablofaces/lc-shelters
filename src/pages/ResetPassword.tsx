import * as React from "react"
import { useState, useEffect } from "react"
import { useNavigate, Link, useSearchParams } from "react-router-dom"
import { useAuth } from "@/hooks/useAuth"
import { Header } from "@/components/layout/Header"
import { Footer } from "@/components/layout/Footer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
import { ArrowLeft, Mail, Lock, CheckCircle } from "lucide-react"

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false)
  
  const { resetPassword, updatePassword, session } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()

  // Check if this is a password update flow (user clicked reset link)
  useEffect(() => {
    const checkRecoveryMode = () => {
      // Check for password recovery token in URL (query params or hash)
      // Supabase uses hash-based redirects by default (#access_token=...)
      const type = searchParams.get('type')
      const accessToken = searchParams.get('access_token')
      
      // Also check hash fragment for Supabase PKCE flow
      const hash = window.location.hash
      const hasRecoveryHash = hash.includes('type=recovery') || hash.includes('access_token=')
      
      if (type === 'recovery' || accessToken || hasRecoveryHash) {
        setIsUpdatingPassword(true)
      } else {
        setIsUpdatingPassword(false)
      }
    }
    
    // Check immediately
    checkRecoveryMode()
    
    // Also listen for hash changes
    window.addEventListener('hashchange', checkRecoveryMode)
    return () => window.removeEventListener('hashchange', checkRecoveryMode)
  }, [searchParams])

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!email) {
      setError("Please enter your email address")
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address")
      return
    }

    setLoading(true)
    setError("")

    try {
      await resetPassword(email)
      setSuccess(true)
      toast({
        title: "Reset link sent!",
        description: "Check your email for the password reset link.",
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reset email")
      toast({
        title: "Reset failed",
        description: err instanceof Error ? err.message : "Failed to send reset email",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!newPassword || !confirmPassword) {
      setError("Please fill in all fields")
      return
    }

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters")
      return
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    setLoading(true)
    setError("")

    try {
      await updatePassword(newPassword)
      setSuccess(true)
      toast({
        title: "Password updated!",
        description: "Your password has been successfully changed.",
      })
      
      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        navigate("/app/dashboard")
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update password")
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Failed to update password",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col w-full">
      <Header />
      
      <main className="flex-1 flex items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-2">
            <div className="flex items-center gap-2">
              {!isUpdatingPassword && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => navigate("/login")}
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              )}
              <CardTitle className="text-2xl font-bold">
                {isUpdatingPassword ? "Set New Password" : "Reset Password"}
              </CardTitle>
            </div>
            <CardDescription>
              {isUpdatingPassword 
                ? "Enter your new password below" 
                : "Enter your email address and we'll send you a link to reset your password"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {success ? (
              <Alert className="border-green-200 bg-green-50">
                {isUpdatingPassword ? <CheckCircle className="h-4 w-4 text-green-600" /> : <Mail className="h-4 w-4" />}
                <AlertDescription>
                  {isUpdatingPassword ? (
                    <>
                      Password updated successfully! Redirecting to dashboard...
                      <br />
                      <span className="text-xs text-muted-foreground mt-2 block">
                        You can now sign in with your new password.
                      </span>
                    </>
                  ) : (
                    <>
                      Password reset link sent! Please check your email and follow the instructions to reset your password.
                      <br />
                      <span className="text-xs text-muted-foreground mt-2 block">
                        The reset link will expire in 1 hour. If you don't see the email, check your spam folder.
                      </span>
                    </>
                  )}
                </AlertDescription>
              </Alert>
            ) : isUpdatingPassword ? (
              <form onSubmit={handleUpdatePassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={loading}
                    required
                    minLength={6}
                  />
                  <p className="text-xs text-muted-foreground">
                    Must be at least 6 characters
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm Password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <Button type="submit" className="w-full" disabled={loading}>
                  <Lock className="mr-2 h-4 w-4" />
                  {loading ? "Updating..." : "Update Password"}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Sending..." : "Send Reset Link"}
                </Button>

                <div className="text-center text-sm text-muted-foreground">
                  Remember your password?{" "}
                  <Link to="/login" className="text-foreground hover:underline">
                    Sign in
                  </Link>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </main>
      
      <Footer />
    </div>
  )
}
