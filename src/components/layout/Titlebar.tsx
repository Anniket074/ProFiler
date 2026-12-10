import { useEffect, useState } from 'react'
import { Maximize2, Minimize2, Minus, Moon, Sparkles, Sun, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TitlebarProps {
  theme: string
  onToggleTheme: () => void
}

export function Titlebar({ theme, onToggleTheme }: TitlebarProps) {
  const [isMaximized, setIsMaximized] = useState(false)
  const isElectron = Boolean(window.workbench?.window)

  useEffect(() => {
    if (!window.workbench?.window) return
    window.workbench.window.isMaximized().then(setIsMaximized)
    return window.workbench.window.onMaximizedChange(setIsMaximized)
  }, [])

  return (
    <header className="drag-region flex h-11 shrink-0 items-center justify-between border-b border-border bg-surface/90 px-3 backdrop-blur-sm select-none">
      <div className="no-drag flex items-center gap-2.5 pl-1">
        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-accent/15 border border-accent/30">
          <span className="h-2.5 w-2.5 rounded-xs bg-accent" />
        </div>
        <span className="text-sm font-semibold tracking-tight text-foreground">ProFiler</span>
      </div>
      <div className="no-drag flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleTheme}
          title={`Theme: ${theme} (click to cycle)`}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-elevated hover:text-foreground cursor-pointer"
        >
          {theme === 'dark' ? (
            <Moon className="h-3.5 w-3.5" />
          ) : theme === 'light' ? (
            <Sun className="h-3.5 w-3.5" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
        </button>
        {isElectron && (
          <div className="ml-1 flex items-center border-l border-border pl-1">
            <button type="button" onClick={() => window.workbench?.window.minimize()} className="flex h-7 w-8 items-center justify-center rounded-md text-muted hover:bg-surface-elevated hover:text-foreground cursor-pointer" aria-label="Minimize"><Minus className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => window.workbench?.window.maximize()} className="flex h-7 w-8 items-center justify-center rounded-md text-muted hover:bg-surface-elevated hover:text-foreground cursor-pointer" aria-label="Maximize">
              {isMaximized ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
            </button>
            <button type="button" onClick={() => window.workbench?.window.close()} className={cn('flex h-7 w-8 items-center justify-center rounded-md text-muted hover:bg-red-500/20 hover:text-red-400 cursor-pointer')} aria-label="Close"><X className="h-3.5 w-3.5" /></button>
          </div>
        )}
      </div>
    </header>
  )
}