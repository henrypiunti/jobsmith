import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'light' | 'dark' | 'system'
type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'jobsmith:theme'
const media = window.matchMedia('(prefers-color-scheme: dark)')

function getStoredTheme(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system'
}

function resolve(theme: Theme): ResolvedTheme {
  return theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
}

function apply(resolved: ResolvedTheme) {
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.style.colorScheme = resolved // barras de rolagem e controles nativos
}

// Aplica o tema antes do primeiro render, evitando "piscar" o tema claro
apply(resolve(getStoredTheme()))

interface ThemeContextValue {
  theme: Theme
  resolvedTheme: ResolvedTheme
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getStoredTheme)
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolve(theme))

  useEffect(() => {
    const update = () => {
      const resolved = resolve(theme)
      setResolvedTheme(resolved)
      apply(resolved)
    }
    update()
    window.api.setTheme(theme) // sincroniza a janela nativa (barra de título etc.)

    if (theme !== 'system') return
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [theme])

  const setTheme = (next: Theme) => {
    localStorage.setItem(STORAGE_KEY, next)
    const resolved = resolve(next)
    const trocar = () => {
      apply(resolved)
      flushSync(() => {
        setThemeState(next)
        setResolvedTheme(resolved)
      })
    }
    // Se as cores mudam, faz uma transição cruzada curta em vez de trocar de uma vez
    if (resolved === resolvedTheme || !document.startViewTransition) trocar()
    else document.startViewTransition(trocar)
  }

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme deve ser usado dentro de <ThemeProvider>')
  return context
}
