"use client"

import { useState, useEffect, useCallback } from 'react'
import { AppSidebar } from './app-sidebar'
import { AppNavbar } from './app-navbar'
import { MobileSidebar } from './mobile-sidebar'
import { DashboardView } from './dashboard-view'
import { GroupsView } from './groups-view'
import { FileExplorer } from './file-explorer'
import { SearchView } from './search-view'
import { AdminPanel } from './admin-panel'
import { SettingsView } from './settings-view'
import { FilePreviewModal } from './file-preview-modal'
import { VersionHistoryPanel } from './version-history-panel'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDoc = any

export function AppShell() {
  const [currentView, setCurrentView] = useState('dashboard')
  const [currentGroupId, setCurrentGroupId] = useState<string | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [previewDocument, setPreviewDocument] = useState<AnyDoc | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [versionHistoryDocument, setVersionHistoryDocument] = useState<AnyDoc | null>(null)
  const [isVersionHistoryOpen, setIsVersionHistoryOpen] = useState(false)
  const [sidebarRefreshKey, setSidebarRefreshKey] = useState(0)

  const refreshSidebar = () => setSidebarRefreshKey(k => k + 1)

  // Ctrl+K / Cmd+K shortcut for search
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault()
      handleNavigate('search')
    }
  }, [])

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  const handleNavigate = (view: string, groupId?: string) => {
    if (view === 'explorer' && groupId) {
      setCurrentView(`explorer-${groupId}`)
      setCurrentGroupId(groupId)
    } else {
      setCurrentView(view)
      setCurrentGroupId(null)
    }
  }

  const handlePreviewDocument = (doc: AnyDoc) => {
    setPreviewDocument(doc)
    setIsPreviewOpen(true)
  }

  const handleVersionHistory = (doc: AnyDoc) => {
    setVersionHistoryDocument(doc)
    setIsVersionHistoryOpen(true)
  }

  const renderContent = () => {
    if (currentView.startsWith('explorer-') && currentGroupId) {
      return (
        <FileExplorer
          groupId={currentGroupId}
          onPreviewDocument={handlePreviewDocument}
          onVersionHistory={handleVersionHistory}
        />
      )
    }

    switch (currentView) {
      case 'dashboard':
        return <DashboardView onSelectGroup={(id) => handleNavigate('explorer', id)} />
      case 'groups':
        return <GroupsView onSelectGroup={(id) => handleNavigate('explorer', id)} onGroupChange={refreshSidebar} />
      case 'search':
        return <SearchView onPreviewDocument={handlePreviewDocument} />
      case 'admin':
        return <AdminPanel onGroupChange={refreshSidebar} />
      case 'settings':
        return <SettingsView />
      default:
        return <DashboardView />
    }
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop Sidebar */}
      <AppSidebar currentView={currentView} onNavigate={handleNavigate} refreshKey={sidebarRefreshKey} />

      {/* Mobile Sidebar */}
      <MobileSidebar
        open={mobileMenuOpen}
        onOpenChange={setMobileMenuOpen}
        currentView={currentView}
        onNavigate={handleNavigate}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <AppNavbar onMenuClick={() => setMobileMenuOpen(true)} onNavigateToGroup={(id) => handleNavigate('explorer', id)} />
        <main className="flex-1 overflow-auto p-4 lg:p-6">
          <div key={currentView} className="animate-in fade-in duration-200">
            {renderContent()}
          </div>
        </main>
      </div>

      {/* File Preview Modal */}
      <FilePreviewModal
        document={previewDocument}
        open={isPreviewOpen}
        onOpenChange={setIsPreviewOpen}
      />

      {/* Version History Panel */}
      <VersionHistoryPanel
        document={versionHistoryDocument}
        open={isVersionHistoryOpen}
        onOpenChange={setIsVersionHistoryOpen}
      />
    </div>
  )
}
