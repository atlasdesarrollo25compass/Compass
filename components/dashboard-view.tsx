"use client"

import { useEffect, useState } from 'react'
import { FileText, FolderOpen, HardDrive, Activity, Upload, Edit, Trash, FolderPlus, Move, Pencil } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { formatRelativeTime, formatFileSize } from '@/lib/mock-data'

interface DashboardData {
  stats: {
    documentCount: number
    groupCount: number
    totalStorage: number
    activityCount: number
  }
  activities: {
    id: string
    user: { name: string }
    action: string
    targetType: string
    targetName: string
    groupName: string
    timestamp: string
  }[]
  recentGroups: {
    id: string
    name: string
    description: string
    color: string
    documentCount: number
  }[]
}

const getActionIcon = (action: string) => {
  switch (action) {
    case 'uploaded': return Upload
    case 'edited': return Edit
    case 'deleted': return Trash
    case 'created': return FolderPlus
    case 'moved': return Move
    case 'renamed': return Pencil
    default: return Activity
  }
}

const getActionLabel = (action: string) => {
  switch (action) {
    case 'uploaded': return 'subió'
    case 'edited': return 'editó'
    case 'deleted': return 'eliminó'
    case 'created': return 'creó'
    case 'moved': return 'movió'
    case 'renamed': return 'renombró'
    default: return action
  }
}

interface DashboardViewProps {
  onSelectGroup?: (groupId: string) => void
}

export function DashboardView({ onSelectGroup }: DashboardViewProps) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard')
      .then(res => res.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-5 w-72" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-16 w-full" /></CardContent></Card>
          ))}
        </div>
      </div>
    )
  }

  const stats = [
    {
      title: 'Total de Documentos',
      value: data.stats.documentCount.toString(),
      description: 'En todos los grupos',
      icon: FileText,
      color: 'text-primary'
    },
    {
      title: 'Total de Grupos',
      value: data.stats.groupCount.toString(),
      description: 'Con acceso',
      icon: FolderOpen,
      color: 'text-success'
    },
    {
      title: 'Almacenamiento',
      value: formatFileSize(data.stats.totalStorage),
      description: 'usado en total',
      icon: HardDrive,
      color: 'text-warning'
    },
    {
      title: 'Actividad Reciente',
      value: data.stats.activityCount.toString(),
      description: 'Acciones recientes',
      icon: Activity,
      color: 'text-chart-5'
    }
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Panel Principal</h1>
        <p className="text-sm text-muted-foreground mt-1">Resumen de tu espacio de documentos</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.title} className="group relative rounded-xl border border-border/60 bg-card p-5 hover:border-border transition-colors">
            <div className="flex items-center justify-between mb-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 ${stat.color}`}>
                <stat.icon className="h-4.5 w-4.5" />
              </div>
            </div>
            <div className="text-2xl font-bold tracking-tight">{stat.value}</div>
            <p className="text-xs text-muted-foreground mt-0.5">{stat.title}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Recent Activity */}
        <div className="lg:col-span-3 rounded-xl border border-border/60 bg-card">
          <div className="px-5 py-4 border-b border-border/40">
            <h2 className="text-sm font-semibold text-foreground">Actividad Reciente</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Últimas acciones en tus grupos</p>
          </div>
          <div className="p-5 space-y-4">
            {data.activities.map((activity) => {
              const ActionIcon = getActionIcon(activity.action)
              return (
                <div key={activity.id} className="flex items-start gap-3">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className="bg-primary/8 text-primary text-[11px] font-medium">
                      {activity.user.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] leading-snug">
                      <span className="font-medium">{activity.user.name}</span>
                      {' '}
                      <span className="text-muted-foreground">{getActionLabel(activity.action)}</span>
                      {' '}
                      <span className="font-medium">{activity.targetName}</span>
                    </p>
                    <div className="flex items-center gap-1.5 mt-1 text-[11px] text-muted-foreground/70">
                      <ActionIcon className="h-3 w-3" />
                      <span>{activity.groupName}</span>
                      <span className="text-muted-foreground/40">·</span>
                      <span>{formatRelativeTime(new Date(activity.timestamp))}</span>
                    </div>
                  </div>
                </div>
              )
            })}
            {data.activities.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">Sin actividad reciente</p>
            )}
          </div>
        </div>

        {/* Quick Access Groups */}
        <div className="lg:col-span-2 rounded-xl border border-border/60 bg-card">
          <div className="px-5 py-4 border-b border-border/40">
            <h2 className="text-sm font-semibold text-foreground">Acceso Rápido</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Tus grupos</p>
          </div>
          <div className="p-3 space-y-1">
            {data.recentGroups.map((group) => (
              <div
                key={group.id}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-accent/50 cursor-pointer transition-colors"
                onClick={() => onSelectGroup?.(group.id)}
              >
                <div
                  className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${group.color}15` }}
                >
                  <FolderOpen className="h-4 w-4" style={{ color: group.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium truncate">{group.name}</p>
                  <p className="text-[11px] text-muted-foreground">{group.documentCount} docs</p>
                </div>
              </div>
            ))}
            {data.recentGroups.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">Sin grupos</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
