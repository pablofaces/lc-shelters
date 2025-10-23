import * as React from "react"
import { Header } from "./Header"
import { Sidebar } from "./Sidebar"
import { Footer } from "./Footer"

interface PageLayoutProps {
  children: React.ReactNode
  isAuthenticated?: boolean
  isAdmin?: boolean
  user?: any
  onSignOut?: () => void
}

export function PageLayout({ 
  children, 
  isAuthenticated = false,
  isAdmin = false,
  user,
  onSignOut 
}: PageLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col w-full">
      <Header user={user} onSignOut={onSignOut} />
      
      <div className="flex flex-1">
        {isAuthenticated && <Sidebar isAdmin={isAdmin} />}
        
        <main className={`flex-1 p-6 md:p-8 max-w-7xl ${isAuthenticated ? 'md:ml-60' : ''}`}>
          {children}
        </main>
      </div>
      
      <Footer />
    </div>
  )
}
