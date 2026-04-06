"use client"

import { useEffect, useState } from 'react'
import { Compass, Home, Settings, FolderOpen, Search, Shield } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth-context'
import { useSiteConfig } from '@/lib/site-config-context'

interface AppSidebarProps {
  currentView: string
  onNavigate: (view: string, groupId?: string) => void
  refreshKey?: number
}

export function AppSidebar({ currentView, onNavigate, refreshKey }: AppSidebarProps) {
  const { user } = useAuth()
  const { config } = useSiteConfig()
  const [groups, setGroups] = useState<{ id: string; name: string; color: string; documentCount?: number }[]>([])

  useEffect(() => {
    fetch('/api/groups')
      .then(res => res.json())
      .then(setGroups)
      .catch(console.error)
  }, [refreshKey])

  const navItems = [
    { id: 'dashboard', label: 'Panel Principal', icon: Home },
    { id: 'groups', label: 'Todos los Grupos', icon: FolderOpen },
    { id: 'search', label: 'Buscar', icon: Search },
    ...(user?.role === 'admin' ? [{ id: 'admin', label: 'Administración', icon: Shield }] : []),
  ]

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-sidebar border-r border-sidebar-border h-screen">
      {/* Brand */}
      <div className="px-5 py-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          {config.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={config.logoUrl} alt="Logo" className="h-8 w-8 rounded-lg object-contain" />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-primary/90">
              <Compass className="h-4.5 w-4.5 text-sidebar-primary-foreground" />
            </div>
          )}
          <div>
            <span className="font-semibold text-[15px] text-sidebar-foreground tracking-tight">{config.siteName}</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
        <div className="pb-1">
          <span className="px-3 text-[10px] font-semibold text-sidebar-foreground/40 uppercase tracking-[0.08em]">
            Navegación
          </span>
        </div>
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={cn(
              "flex items-center gap-3 w-full px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150",
              currentView === item.id
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/60 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
          </button>
        ))}

        {/* Groups section */}
        <div className="pt-5 pb-1">
          <span className="px-3 text-[10px] font-semibold text-sidebar-foreground/40 uppercase tracking-[0.08em]">
            Mis Grupos
          </span>
        </div>

        {groups.slice(0, 8).map((group) => (
          <button
            key={group.id}
            onClick={() => onNavigate('explorer', group.id)}
            className={cn(
              "flex items-center gap-3 w-full px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150",
              currentView === `explorer-${group.id}`
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/60 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
            )}
          >
            <div
              className="h-2.5 w-2.5 rounded-[3px] shrink-0 ring-1 ring-white/10"
              style={{ backgroundColor: group.color }}
            />
            <span className="truncate flex-1">{group.name}</span>
            {typeof group.documentCount === 'number' && (
              <span className="text-[10px] text-sidebar-foreground/30 shrink-0">{group.documentCount}</span>
            )}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-3 py-3 border-t border-sidebar-border">
        <button
          onClick={() => onNavigate('settings')}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-[13px] font-medium text-sidebar-foreground/50 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground transition-all duration-150"
        >
          <Settings className="h-4 w-4" />
          Configuración
        </button>
      </div>
    </aside>
  )
}
