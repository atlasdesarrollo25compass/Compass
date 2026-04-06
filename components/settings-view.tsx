"use client"

import { useState, useEffect, useRef } from 'react'
import { Upload, Palette, Check, Loader2, ImageIcon, Type, Pipette } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/lib/auth-context'
import { extractColorsFromImage } from '@/lib/color-utils'

interface SiteConfig {
  id: string
  siteName: string
  logoPath: string | null
  primaryColor: string
  accentColor: string
}

export function SettingsView() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [config, setConfig] = useState<SiteConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [extractedColors, setExtractedColors] = useState<string[]>([])
  const [logoPreview, setLogoPreview] = useState<string | null>(null)

  // Form state
  const [siteName, setSiteName] = useState('')
  const [primaryColor, setPrimaryColor] = useState('#4F46E5')
  const [accentColor, setAccentColor] = useState('#F59E0B')

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then((data: SiteConfig) => {
        setConfig(data)
        setSiteName(data.siteName)
        setPrimaryColor(data.primaryColor)
        setAccentColor(data.accentColor)
        if (data.logoPath) {
          setLogoPreview(`/api/settings/logo?t=${Date.now()}`)
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  // Extract colors when logo is loaded
  useEffect(() => {
    if (logoPreview) {
      extractColorsFromImage(logoPreview, 6)
        .then(setExtractedColors)
        .catch(() => setExtractedColors([]))
    }
  }, [logoPreview])

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    const formData = new FormData()
    formData.append('logo', file)

    try {
      const res = await fetch('/api/settings/logo', { method: 'POST', body: formData })
      if (res.ok) {
        const data = await res.json()
        setConfig(data)
        // Force reload logo preview
        setLogoPreview(`/api/settings/logo?t=${Date.now()}`)
      }
    } catch (err) {
      console.error(err)
    }
    setUploading(false)
    e.target.value = ''
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteName, primaryColor, accentColor }),
      })
      if (res.ok) {
        const data = await res.json()
        setConfig(data)
        setSaved(true)
        // Apply colors immediately
        applyThemeColors(primaryColor, accentColor)
        setTimeout(() => setSaved(false), 2000)
      }
    } catch (err) {
      console.error(err)
    }
    setSaving(false)
  }

  const applyThemeColors = (primary: string, accent: string) => {
    const root = document.documentElement
    root.style.setProperty('--custom-primary', primary)
    root.style.setProperty('--custom-accent', accent)
    // Dispatch event so other components can react
    window.dispatchEvent(new CustomEvent('theme-changed', { detail: { primary, accent } }))
  }

  const handleSelectExtractedColor = (hex: string, target: 'primary' | 'accent') => {
    if (target === 'primary') {
      setPrimaryColor(hex)
    } else {
      setAccentColor(hex)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Configuración</h1>
          <p className="text-sm text-muted-foreground mt-1">Solo los administradores pueden modificar la configuración</p>
        </div>
        <div className="rounded-xl border border-border/60 bg-card p-8 text-center">
          <p className="text-sm text-muted-foreground">No tienes permisos para editar la configuración del sitio.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Configuración</h1>
        <p className="text-sm text-muted-foreground mt-1">Personaliza la apariencia de tu plataforma</p>
      </div>

      {/* Logo Section */}
      <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border/40">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-[15px] font-semibold">Logo de la Empresa</h2>
          </div>
          <p className="text-[12px] text-muted-foreground mt-1">Sube tu logo y los colores se extraerán automáticamente</p>
        </div>
        <div className="p-5">
          <div className="flex items-start gap-5">
            {/* Logo Preview */}
            <div
              className="h-24 w-24 rounded-xl border-2 border-dashed border-border/60 flex items-center justify-center bg-muted/20 shrink-0 overflow-hidden cursor-pointer hover:border-primary/40 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              {logoPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoPreview} alt="Logo" className="h-full w-full object-contain p-1" />
              ) : (
                <div className="text-center">
                  <Upload className="h-6 w-6 text-muted-foreground/40 mx-auto" />
                  <span className="text-[10px] text-muted-foreground/50 mt-1 block">Subir</span>
                </div>
              )}
            </div>

            <div className="flex-1 space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadLogo}
              />
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Subiendo...</>
                ) : (
                  <><Upload className="mr-1.5 h-3.5 w-3.5" /> {logoPreview ? 'Cambiar Logo' : 'Subir Logo'}</>
                )}
              </Button>
              <p className="text-[11px] text-muted-foreground/60">PNG, JPG, SVG o WebP. Máximo 5MB.</p>

              {/* Extracted Colors */}
              {extractedColors.length > 0 && (
                <div className="pt-2">
                  <p className="text-[11px] font-semibold text-muted-foreground/60 uppercase tracking-wider mb-2">
                    Colores detectados del logo
                  </p>
                  <div className="flex gap-2">
                    {extractedColors.map((color, i) => (
                      <div key={i} className="group relative">
                        <button
                          className="h-8 w-8 rounded-lg border border-border/60 shadow-sm hover:scale-110 transition-transform"
                          style={{ backgroundColor: color }}
                          title={color}
                          onClick={() => handleSelectExtractedColor(color, 'primary')}
                        />
                        <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-[9px] text-muted-foreground whitespace-nowrap">{color}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-muted-foreground/40 mt-4">
                    Haz clic en un color para usarlo como color primario
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Site Name */}
      <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border/40">
          <div className="flex items-center gap-2">
            <Type className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-[15px] font-semibold">Nombre del Sitio</h2>
          </div>
        </div>
        <div className="p-5">
          <Input
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            placeholder="Compass Point"
            className="max-w-sm h-9 text-sm"
          />
          <p className="text-[11px] text-muted-foreground/60 mt-2">Se muestra en el sidebar y la página de login</p>
        </div>
      </div>

      {/* Colors Section */}
      <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border/40">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-[15px] font-semibold">Colores de Marca</h2>
          </div>
          <p className="text-[12px] text-muted-foreground mt-1">Define los colores principales de la interfaz</p>
        </div>
        <div className="p-5 space-y-5">
          {/* Primary Color */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <div
                className="h-10 w-10 rounded-xl border border-border/60 shadow-sm"
                style={{ backgroundColor: primaryColor }}
              />
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </div>
            <div className="flex-1">
              <label className="text-[13px] font-medium">Color Primario</label>
              <p className="text-[11px] text-muted-foreground/60">Botones, enlaces y elementos activos</p>
            </div>
            <div className="flex items-center gap-2">
              <Pipette className="h-3.5 w-3.5 text-muted-foreground/40" />
              <Input
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-28 h-8 text-xs font-mono"
                maxLength={7}
              />
            </div>
          </div>

          {/* Accent Color */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <div
                className="h-10 w-10 rounded-xl border border-border/60 shadow-sm"
                style={{ backgroundColor: accentColor }}
              />
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </div>
            <div className="flex-1">
              <label className="text-[13px] font-medium">Color de Acento</label>
              <p className="text-[11px] text-muted-foreground/60">Indicadores, badges y highlights</p>
            </div>
            <div className="flex items-center gap-2">
              <Pipette className="h-3.5 w-3.5 text-muted-foreground/40" />
              <Input
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-28 h-8 text-xs font-mono"
                maxLength={7}
              />
            </div>
          </div>

          {/* Preview */}
          <div className="rounded-lg bg-muted/30 p-4">
            <p className="text-[11px] font-semibold text-muted-foreground/60 uppercase tracking-wider mb-3">Vista previa</p>
            <div className="flex items-center gap-3">
              <div className="h-9 px-4 rounded-lg flex items-center text-white text-xs font-medium" style={{ backgroundColor: primaryColor }}>
                Botón Primario
              </div>
              <div className="h-9 px-4 rounded-lg flex items-center text-white text-xs font-medium" style={{ backgroundColor: accentColor }}>
                Botón Acento
              </div>
              <div className="h-5 px-2 rounded text-[10px] font-medium flex items-center" style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}>
                Badge
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="rounded-xl border border-border/60 bg-card p-5">
        <div className="flex items-center gap-4">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="h-10 px-8 text-sm font-semibold text-white shadow-sm"
            style={{ backgroundColor: primaryColor }}
          >
            {saving ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</>
            ) : saved ? (
              <><Check className="mr-2 h-4 w-4" /> ¡Guardado!</>
            ) : (
              'Guardar Cambios'
            )}
          </Button>
          <p className="text-[12px] text-muted-foreground/60">Los cambios de color se aplican inmediatamente al guardar</p>
        </div>
      </div>
    </div>
  )
}
