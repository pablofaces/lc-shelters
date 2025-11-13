import * as React from "react"
import { Header } from "./Header"
import { Sidebar } from "./Sidebar"
import { Footer } from "./Footer"
import { useAuth } from "@/hooks/useAuth"
import { useTenant } from "@/hooks/useTenant"

interface PageLayoutProps {
  children: React.ReactNode
}

export function PageLayout({ children }: PageLayoutProps) {
  const { user } = useAuth()
  const { currentTenant } = useTenant()
  
  const isAuthenticated = !!user
  const isAdmin = currentTenant?.role === 'Admin' || currentTenant?.role === 'Owner'

  return (
    <div className="min-h-screen flex flex-col w-full">
      <Header />
      
      <div className="flex flex-1 overflow-auto">
        {isAuthenticated && <Sidebar isAdmin={isAdmin} />}
        
        <main className={`flex-1 p-6 md:p-8 max-w-7xl overflow-y-auto ${isAuthenticated ? 'md:ml-60' : ''}`}>
          {children}
        </main>
      </div>
      
      <Footer />
    </div>
  )
}
