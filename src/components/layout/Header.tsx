import * as React from "react"
import { Link, useNavigate, useLocation } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Menu } from "lucide-react"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { useAuth } from "@/hooks/useAuth"
import { TenantSelector } from "@/components/auth/TenantSelector"
import { NotificationCenter } from "@/components/notifications/NotificationCenter"
import { UserMenu } from "@/components/layout/UserMenu"

export function Header() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  
  // Hide user menu and notifications on password reset page
  const isResetPasswordPage = location.pathname === '/reset-password'

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Sign out failed:', error)
    }
  }

  const navLinks = [
    { label: "Downloads", href: "/downloads" },
    { label: "FAQs", href: "/faqs" },
  ]

  return (
    <header className="sticky top-0 z-50 h-16 w-full border-b border-gray-100 bg-white">
      <div className="flex h-full items-center justify-between px-6">
        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-black">
          Faces
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6">
          {!user && navLinks.map((link) => (
            <Link
              key={link.href}
              to={link.href}
              className="text-sm font-medium text-gray-400 hover:text-black transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right Section */}
        <div className="flex items-center gap-3">
          {user && !isResetPasswordPage ? (
            <>
              <TenantSelector />
              <NotificationCenter />
              <UserMenu />
            </>
          ) : !isResetPasswordPage ? (
            <Button onClick={() => navigate("/login")}>Login</Button>
          ) : null}

          {/* Mobile Menu */}
          {!user && (
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-64">
                <nav className="flex flex-col gap-4 mt-8">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      to={link.href}
                      className="text-base font-medium text-gray-400 hover:text-black transition-colors"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          )}
        </div>
      </div>
    </header>
  )
}
