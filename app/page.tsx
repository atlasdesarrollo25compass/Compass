"use client"

import { AuthProvider, useAuth } from '@/lib/auth-context'
import { SiteConfigProvider } from '@/lib/site-config-context'
import { LoginPage } from '@/components/login-page'
import { AppShell } from '@/components/app-shell'
import { ChangePasswordModal } from '@/components/change-password-modal'

function AppContent() {
  const { isAuthenticated, mustChangePassword, clearMustChangePassword } = useAuth()

  if (!isAuthenticated) {
    return <LoginPage />
  }

  return (
    <SiteConfigProvider>
      <AppShell />
      <ChangePasswordModal
        open={mustChangePassword}
        onSuccess={clearMustChangePassword}
      />
    </SiteConfigProvider>
  )
}

export default function Home() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
