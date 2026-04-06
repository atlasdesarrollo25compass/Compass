"use client"

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { hexToOklchApprox } from './color-utils'

interface SiteConfig {
  siteName: string
  logoPath: string | null
  primaryColor: string
  accentColor: string
  logoUrl: string | null
}

interface SiteConfigContextType {
  config: SiteConfig
  refreshConfig: () => void
}

const defaultConfig: SiteConfig = {
  siteName: 'Compass Point',
  logoPath: null,
  primaryColor: '#4F46E5',
  accentColor: '#F59E0B',
  logoUrl: null,
}

const SiteConfigContext = createContext<SiteConfigContextType>({
  config: defaultConfig,
  refreshConfig: () => {},
})

export function useSiteConfig() {
  return useContext(SiteConfigContext)
}

function applyColorsToCSS(primary: string, accent: string) {
  const root = document.documentElement

  // Convert hex to oklch values wrapped in oklch() for CSS custom properties
  const primaryOklch = `oklch(${hexToOklchApprox(primary)})`
  const accentOklch = `oklch(${hexToOklchApprox(accent)})`

  // Override all primary-related CSS custom properties
  root.style.setProperty('--primary', primaryOklch)
  root.style.setProperty('--ring', primaryOklch)
  root.style.setProperty('--chart-1', primaryOklch)
  root.style.setProperty('--sidebar-primary', primaryOklch)
  root.style.setProperty('--sidebar-ring', primaryOklch)

  // Accent / chart colors
  root.style.setProperty('--chart-4', accentOklch)
  root.style.setProperty('--warning', accentOklch)
}

export function SiteConfigProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<SiteConfig>(defaultConfig)

  const fetchConfig = useCallback(() => {
    fetch('/api/settings')
      .then(res => {
        if (!res.ok) throw new Error('Not auth')
        return res.json()
      })
      .then((data) => {
        const newConfig: SiteConfig = {
          siteName: data.siteName || 'Compass Point',
          logoPath: data.logoPath,
          primaryColor: data.primaryColor || '#4F46E5',
          accentColor: data.accentColor || '#F59E0B',
          logoUrl: data.logoPath ? `/api/settings/logo?t=${Date.now()}` : null,
        }
        setConfig(newConfig)
        applyColorsToCSS(newConfig.primaryColor, newConfig.accentColor)
      })
      .catch(() => {
        // Not logged in yet or error — use defaults
      })
  }, [])

  useEffect(() => {
    fetchConfig()

    // Listen for theme changes from settings view
    const handler = () => fetchConfig()
    window.addEventListener('theme-changed', handler)
    return () => window.removeEventListener('theme-changed', handler)
  }, [fetchConfig])

  return (
    <SiteConfigContext.Provider value={{ config, refreshConfig: fetchConfig }}>
      {children}
    </SiteConfigContext.Provider>
  )
}
