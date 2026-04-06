"use client"

import { useEffect } from 'react'

export function DynamicFavicon() {
  useEffect(() => {
    async function updateFavicon() {
      try {
        const res = await fetch('/api/settings/public')
        if (!res.ok) return
        const data = await res.json()
        if (!data.hasLogo) return

        // Remove existing favicons
        const existingLinks = document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')
        existingLinks.forEach(link => link.remove())

        // Add dynamic favicon from site config logo
        const link = document.createElement('link')
        link.rel = 'icon'
        link.href = '/api/settings/logo'
        document.head.appendChild(link)

        const appleLink = document.createElement('link')
        appleLink.rel = 'apple-touch-icon'
        appleLink.href = '/api/settings/logo'
        document.head.appendChild(appleLink)
      } catch {
        // Keep default favicon on error
      }
    }
    updateFavicon()
  }, [])

  return null
}
