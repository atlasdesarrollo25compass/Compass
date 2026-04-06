"use client"

import { Bell, LogOut, Menu, User, ChevronDown, Sun, Moon } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/lib/auth-context'
import { formatRelativeTime } from '@/lib/mock-data'
import { useState, useEffect } from 'react'
import { useTheme } from 'next-themes'
import { UserProfileModal } from './user-profile-modal'

interface AppNavbarProps {
  onMenuClick: () => void
  onNavigateToGroup?: (groupId: string) => void
}

interface NotificationItem {
  id: string
  message: string
  groupId: string
  groupName: string
  timestamp: string
  read: boolean
}

export function AppNavbar({ onMenuClick, onNavigateToGroup }: AppNavbarProps) {
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const [notificationList, setNotificationList] = useState<NotificationItem[]>([])
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  
  useEffect(() => {
    fetch('/api/notifications')
      .then(res => res.json())
      .then(setNotificationList)
      .catch(console.error)
  }, [])

  const unreadCount = notificationList.filter(n => !n.read).length

  const markAllAsRead = async () => {
    try {
      await fetch('/api/notifications', { method: 'PATCH' })
      setNotificationList(prev => prev.map(n => ({ ...n, read: true })))
    } catch (err) {
      console.error(err)
    }
  }

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'admin': return 'default'
      case 'editor': return 'secondary'
      default: return 'outline'
    }
  }

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'ADMIN'
      case 'editor': return 'EDITOR'
      case 'reader': return 'LECTOR'
      default: return role?.toUpperCase()
    }
  }

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border/50 bg-background/80 backdrop-blur-sm px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden h-8 w-8"
          onClick={onMenuClick}
        >
          <Menu className="h-4 w-4" />
          <span className="sr-only">Abrir menú</span>
        </Button>
      </div>

      <div className="flex items-center gap-2">
        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative h-8 w-8">
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                  {unreadCount}
                </span>
              )}
              <span className="sr-only">Notificaciones</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <div className="flex items-center justify-between px-3 py-2.5 border-b border-border/50">
              <span className="text-[13px] font-semibold">Notificaciones</span>
              {unreadCount > 0 && (
                <button onClick={markAllAsRead} className="text-[11px] text-primary hover:underline">
                  Marcar como leído
                </button>
              )}
            </div>
            <div className="max-h-72 overflow-y-auto">
              {notificationList.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-muted-foreground">
                  Sin notificaciones
                </div>
              ) : (
                notificationList.map((notification) => (
                  <div
                    key={notification.id}
                    className={`px-3 py-2.5 border-b border-border/30 last:border-0 transition-colors cursor-pointer hover:bg-accent/50 ${
                      !notification.read ? 'bg-primary/5' : ''
                    }`}
                    onClick={() => onNavigateToGroup?.(notification.groupId)}
                  >
                    <p className="text-[13px] leading-snug">{notification.message}</p>
                    <div className="flex items-center gap-1.5 mt-1 text-[11px] text-muted-foreground/70">
                      <span>{notification.groupName}</span>
                      <span className="text-muted-foreground/40">·</span>
                      <span>{formatRelativeTime(new Date(notification.timestamp))}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 px-2 h-8">
              <Avatar className="h-7 w-7">
                <AvatarFallback className="bg-primary/10 text-primary text-[11px] font-medium">
                  {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="hidden md:flex flex-col items-start">
                <span className="text-[13px] font-medium leading-tight">{user?.name}</span>
                <span className="text-[10px] text-muted-foreground/70 uppercase tracking-wider font-medium">
                  {getRoleLabel(user?.role || '')}
                </span>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground/50 hidden md:block" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <div className="px-3 py-2">
              <p className="text-[13px] font-medium">{user?.name}</p>
              <p className="text-[11px] text-muted-foreground">{user?.email}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-[13px]" onClick={() => setIsProfileOpen(true)}>
              <User className="mr-2 h-4 w-4" />
              Perfil
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive text-[13px]">
              <LogOut className="mr-2 h-4 w-4" />
              Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Cambiar tema</span>
        </Button>
      </div>

      <UserProfileModal open={isProfileOpen} onOpenChange={setIsProfileOpen} />
    </header>
  )
}
