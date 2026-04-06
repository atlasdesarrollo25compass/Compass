"use client"

import { useState, useEffect } from 'react'
import { Compass, Eye, EyeOff, Loader2, ArrowRight, Shield, FileText, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/lib/auth-context'

interface PublicConfig {
  siteName: string
  primaryColor: string
  accentColor: string
  hasLogo: boolean
}

export function LoginPage() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [branding, setBranding] = useState<PublicConfig | null>(null)

  useEffect(() => {
    fetch('/api/settings/public')
      .then(res => res.json())
      .then(setBranding)
      .catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!email) {
      setError('El correo es requerido')
      return
    }
    if (!password) {
      setError('La contraseña es requerida')
      return
    }

    setIsLoading(true)
    const success = await login(email, password)
    setIsLoading(false)

    if (!success) {
      setError('Credenciales inválidas')
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel — Dark branding */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[50%] relative overflow-hidden bg-slate-900">
        {/* Subtle geometric pattern */}
        <div className="absolute inset-0 opacity-[0.03]">
          <svg width="100%" height="100%">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        {/* Gradient orb */}
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-0 w-80 h-80 bg-indigo-500/8 rounded-full blur-3xl" />

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between w-full p-12 xl:p-16">
          {/* Top — Logo & Name */}
          <div className="flex items-center gap-3">
            {branding?.hasLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/api/settings/logo"
                alt="Logo"
                className="h-10 w-10 rounded-xl object-contain"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm">
                <Compass className="h-5 w-5 text-white" />
              </div>
            )}
            <span className="text-white/90 font-semibold text-lg tracking-tight">
              {branding?.siteName || 'Compass Point'}
            </span>
          </div>

          {/* Center — Hero text */}
          <div className="space-y-6">
            <h2 className="text-4xl xl:text-5xl font-bold text-white leading-tight tracking-tight">
              Gestión documental<br />
              <span className="text-blue-400">segura y eficiente</span>
            </h2>
            <p className="text-white/50 text-base max-w-md leading-relaxed">
              Organiza, controla versiones y colabora en documentos con tu equipo de forma centralizada.
            </p>

            {/* Feature pills */}
            <div className="flex flex-col gap-3 pt-4">
              <div className="flex items-center gap-3 text-white/40">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5">
                  <Shield className="h-4 w-4 text-blue-400" />
                </div>
                <span className="text-sm">Control de acceso por roles</span>
              </div>
              <div className="flex items-center gap-3 text-white/40">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5">
                  <FileText className="h-4 w-4 text-blue-400" />
                </div>
                <span className="text-sm">Historial de versiones completo</span>
              </div>
              <div className="flex items-center gap-3 text-white/40">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5">
                  <Users className="h-4 w-4 text-blue-400" />
                </div>
                <span className="text-sm">Colaboración en grupos de trabajo</span>
              </div>
            </div>
          </div>

          {/* Bottom — Credits */}
          <div className="space-y-1">
            <p className="text-[11px] text-white/25 uppercase tracking-widest">Desarrollado por</p>
            <p className="text-sm text-white/40">Pablo Tomas Landeros Mena</p>
            <p className="text-[11px] text-white/20">Departamento Informatica — Compass Security</p>
          </div>
        </div>
      </div>

      {/* Right Panel — Login form */}
      <div className="flex-1 flex flex-col items-center justify-center bg-background p-6 sm:p-8 relative">
        {/* Subtle background texture */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.01)_1px,transparent_1px)] bg-[size:32px_32px] dark:bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)]" />

        <div className="relative w-full max-w-sm">
          {/* Mobile logo (hidden on desktop since it's in left panel) */}
          <div className="text-center mb-8 lg:hidden">
            {branding?.hasLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/api/settings/logo"
                alt="Logo"
                className="mx-auto mb-4 h-12 w-12 rounded-xl object-contain shadow-lg"
              />
            ) : (
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 shadow-lg">
                <Compass className="h-6 w-6 text-white" />
              </div>
            )}
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              {branding?.siteName || 'Compass Point'}
            </h1>
          </div>

          {/* Desktop header */}
          <div className="hidden lg:block mb-8">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Iniciar sesión
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Ingresa tus credenciales para continuar
            </p>
          </div>

          {/* Form */}
          <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Correo electrónico
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="tu@empresa.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  className="h-11 bg-muted/40 border-border/50 focus:bg-background transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Contraseña
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Ingresa tu contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    className="h-11 pr-10 bg-muted/40 border-border/50 focus:bg-background transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-11 font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-white/90"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Ingresando...
                  </>
                ) : (
                  <>
                    Iniciar sesión
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </div>

          {/* Mobile credits */}
          <div className="mt-6 text-center space-y-1 lg:hidden">
            <p className="text-xs font-medium text-muted-foreground/80">Compass-Point</p>
            <p className="text-[11px] text-muted-foreground/60">
              Creado por Pablo Tomas Landeros Mena
            </p>
            <p className="text-[11px] text-muted-foreground/50">
              Departamento Informatica — Compass Security
            </p>
          </div>

          {/* Desktop subtle footer */}
          <p className="hidden lg:block mt-8 text-center text-[11px] text-muted-foreground/40">
            Compass-Point — Compass Security
          </p>
        </div>
      </div>
    </div>
  )
}
