"use client"

import { createContext, useContext, type ReactNode } from 'react'
import { SessionProvider, useSession, signIn, signOut } from 'next-auth/react'

interface AuthUser {
  id: string
  name: string
  email: string
  role: string
  mustChangePassword: boolean
}

interface AuthContextType {
  user: AuthUser | null
  isAuthenticated: boolean
  mustChangePassword: boolean
  clearMustChangePassword: () => void
  login: (email: string, password: string) => Promise<boolean>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function AuthContextProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession()

  const user: AuthUser | null = session?.user
    ? {
        id: session.user.id as string,
        name: session.user.name || '',
        email: session.user.email || '',
        role: (session.user as { role?: string }).role || 'reader',
        mustChangePassword: (session.user as { mustChangePassword?: boolean }).mustChangePassword ?? false,
      }
    : null

  const login = async (email: string, password: string): Promise<boolean> => {
    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    })
    return result?.ok ?? false
  }

  const logout = () => {
    signOut({ redirect: false })
  }

  if (status === 'loading') {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, mustChangePassword: user?.mustChangePassword ?? false, clearMustChangePassword: () => { signOut({ redirect: false }) }, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <AuthContextProvider>{children}</AuthContextProvider>
    </SessionProvider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
