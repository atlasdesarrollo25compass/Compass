"use client"

import { useEffect, useState } from 'react'
import { Compass, Home, Settings, FolderOpen, Search, Shield } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth-context'
import { useSiteConfig } from '@/lib/site-config-context'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'

interface MobileSidebarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentView: string
  onNavigate: (view: string, groupId?: string) => void
}

export function MobileSidebar({ open, onOpenChange, currentView, onNavigate }: MobileSidebarProps) {
  const { user } = useAuth()
  const { config } = useSiteConfig()
  const [groups, setGroups] = useState<{ id: string; name: string; color: string }[]>([])

  useEffect(() => {
    if (open) {
      fetch('/api/groups')
        .then(res => res.json())
        .then(setGroups)
        .catch(console.error)
    }
  }, [open])

  const navItems = [
    { id: 'dashboard', label: 'Panel Principal', icon: Home },
    { id: 'groups', label: 'Todos los Grupos', icon: FolderOpen },
    { id: 'search', label: 'Buscar', icon: Search },
    ...(user?.role === 'admin' ? [{ id: 'admin', label: 'Administración', icon: Shield }] : []),
  ]

  const handleNavigate = (view: string, groupId?: string) => {
    onNavigate(view, groupId)
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-72 bg-sidebar border-sidebar-border p-0">
        <SheetHeader className="px-5 py-4 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            {config.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={config.logoUrl} alt="Logo" className="h-8 w-8 rounded-lg object-contain" />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-primary/90">
                <Compass className="h-4.5 w-4.5 text-sidebar-primary-foreground" />
              </div>
            )}
            <SheetTitle className="font-semibold text-[15px] text-sidebar-foreground tracking-tight">{config.siteName}</SheetTitle>
          </div>
          <SheetDescription className="sr-only">Menú de navegación</SheetDescription>
        </SheetHeader>

        <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
          <div className="pb-1">
            <span className="px-3 text-[10px] font-semibold text-sidebar-foreground/40 uppercase tracking-[0.08em]">Navegación</span>
          </div>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavigate(item.id)}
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

          <div className="pt-5 pb-1">
            <span className="px-3 text-[10px] font-semibold text-sidebar-foreground/40 uppercase tracking-[0.08em]">Mis Grupos</span>
          </div>

          {groups.slice(0, 8).map((group) => (
            <button
              key={group.id}
              onClick={() => handleNavigate('explorer', group.id)}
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
              <span className="truncate">{group.name}</span>
            </button>
          ))}
        </nav>

        <div className="px-3 py-3 border-t border-sidebar-border">
          <button
            onClick={() => handleNavigate('settings')}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-[13px] font-medium text-sidebar-foreground/50 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground transition-all duration-150"
          >
            <Settings className="h-4 w-4" />
            Configuración
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
