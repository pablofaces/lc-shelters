import * as React from "react"
import { NavLink } from "react-router-dom"
import { 
  Home, 
  Folder, 
  FileText, 
  Upload, 
  Settings, 
  Users, 
  LogOut, 
  Inbox,
  CheckSquare,
  BarChart3,
  Archive,
  Sliders,
  HelpCircle
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useTenant } from "@/hooks/useTenant"

interface SidebarProps {
  isAdmin?: boolean
  className?: string
}

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  adminOnly?: boolean
  facesOnly?: boolean
}

export function Sidebar({ isAdmin = false, className }: SidebarProps) {
  const { currentTenant } = useTenant()
  const isFaces = currentTenant?.tenant_type === 'Faces'

  const navItems: NavItem[] = [
    { label: "Dashboard", href: "/app/dashboard", icon: Home },
    { label: "Submittals", href: "/app/faces-submittals", icon: Inbox, facesOnly: true },
    { label: "Scoring Weights", href: "/app/scoring-weights-management", icon: Sliders, facesOnly: true },
    { label: "Shelved Projects", href: "/app/shelved-projects-dashboard", icon: Archive, facesOnly: true },
    { label: "Applications", href: "/app/projects", icon: Folder },
    { label: "Tasks", href: "/app/tasks", icon: CheckSquare },
    { label: "Analytics", href: "/app/analytics", icon: BarChart3 },
    { label: "Documents", href: "/app/documents", icon: FileText },
    { label: "Help", href: "/app/help", icon: HelpCircle },
    { label: "Users", href: "/app/admin/users", icon: Users, adminOnly: true },
    { label: "Settings", href: "/app/admin/settings", icon: Settings, adminOnly: true },
  ]

  const visibleItems = navItems.filter(item => {
    if (item.adminOnly && !isAdmin) return false
    if (item.facesOnly && !isFaces) return false
    return true
  })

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
