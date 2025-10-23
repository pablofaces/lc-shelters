import * as React from "react"
import { NavLink } from "react-router-dom"
import { 
  Home,
  Folder, 
  FileText, 
  Users, 
  Settings 
} from "lucide-react"
import { cn } from "@/lib/utils"

interface SidebarProps {
  isAdmin?: boolean
  className?: string
}

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  adminOnly?: boolean
}

export function Sidebar({ isAdmin = false, className }: SidebarProps) {
  const navItems: NavItem[] = [
    { label: "Dashboard", href: "/app/dashboard", icon: Home },
    { label: "Projects", href: "/app/projects", icon: Folder },
    { label: "Documents", href: "/app/documents", icon: FileText },
    { label: "Users", href: "/app/admin/users", icon: Users, adminOnly: true },
    { label: "Settings", href: "/app/admin/settings", icon: Settings, adminOnly: true },
  ]

  const visibleItems = navItems.filter(item => !item.adminOnly || isAdmin)

  return (
    <aside className={cn(
      "w-60 border-r border-gray-100 bg-white h-[calc(100vh-64px)]",
      "fixed left-0 top-16 hidden md:block",
      className
    )}>
      <nav className="p-4 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.href}
              to={item.href}
              className={({ isActive }) => cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all",
                "text-gray-400 hover:bg-gray-50 hover:text-black",
                isActive && "bg-gray-50 text-black border-l-2 border-black"
              )}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              {item.label}
            </NavLink>
          )
        })}
      </nav>
    </aside>
  )
}
