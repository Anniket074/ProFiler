import { useEffect, useState } from 'react'
import { Titlebar } from '@/components/layout/Titlebar'
import { FileExplorerView } from '@/components/views/FileExplorerView'

export type ThemeId = 'dark' | 'light' | 'glass'

export function App() {
  const [theme, setTheme] = useState<ThemeId>(() => {
    try { return (localStorage.getItem('profiler:theme') as ThemeId) || 'dark' } catch { return 'dark' }
  })

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark', 'light', 'glass')
    root.classList.add(theme)
    root.setAttribute('data-theme', theme)
    localStorage.setItem('profiler:theme', theme)
  }, [theme])

  function cycleTheme() {
    setTheme((t) => (t === 'dark' ? 'light' : t === 'light' ? 'glass' : 'dark'))
  }

  return (
    <div className={`relative flex h-[100dvh] w-full flex-col overflow-hidden bg-background text-foreground ${theme === 'glass' ? 'glass' : ''}`}>
      <Titlebar theme={theme} onToggleTheme={cycleTheme} />
      <main className="min-h-0 flex-1 overflow-hidden">
        <FileExplorerView />
      </main>
    </div>
  )
}

export default App