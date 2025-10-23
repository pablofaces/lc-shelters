import * as React from "react"
import { NavLink } from "react-router-dom"
import { 
  FolderOpen, 
  TrendingUp, 
  BarChart3, 
  UserPlus, 
  Building2, 
  MapPin, 
  Bell 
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
    { label: "Projects", href: "/app/projects", icon: FolderOpen },
    { label: "Progress", href: "/app/progress", icon: TrendingUp },
    { label: "Analytics", href: "/app/analytics", icon: BarChart3, adminOnly: true },
    { label: "Invite", href: "/app/admin/invite", icon: UserPlus, adminOnly: true },
    { label: "Tenants", href: "/app/admin/tenants", icon: Building2, adminOnly: true },
    { label: "Bus Stops", href: "/app/admin/bus-stops", icon: MapPin, adminOnly: true },
    { label: "Notification Log", href: "/app/admin/notifications", icon: Bell, adminOnly: true },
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
