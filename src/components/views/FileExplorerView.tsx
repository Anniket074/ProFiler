import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Download,
  Eye,
  File,
  Folder,
  FolderPlus,
  Grid3X3,
  HardDrive,
  Home,
  List,
  MoreVertical,
  Pencil,
  RefreshCw,
  Search,
  Star,
  Table2,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useFileExplorer } from '@/hooks/useFileExplorer'
import { formatBytes, formatDate, baseName } from '@/lib/format'
import { CATEGORY_COLOR } from '@/types/workspace'
import type { FileEntry } from '@/types/workspace'

const ROW_HEIGHT = 34

export function FileExplorerView() {
  const fe = useFileExplorer()
  const [pathInput, setPathInput] = useState('')
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; entry: FileEntry } | null>(null)
  const [createFolderOpen, setCreateFolderOpen] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState<FileEntry | null>(null)
  const [renameName, setRenameName] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteTargets, setDeleteTargets] = useState<FileEntry[]>([])
  const [permanentDelete, setPermanentDelete] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [scanOpen, setScanOpen] = useState(false)
  const [categoryView, setCategoryView] = useState(false)
  const [scanResult, setScanResult] = useState<any>(null)
  const [categoryOpen, setCategoryOpen] = useState(false)
  const [categoryTarget, setCategoryTarget] = useState<FileEntry | null>(null)
  const [categoryValue, setCategoryValue] = useState('Folders')

  const containerRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [viewportHeight, setViewportHeight] = useState(500)

  useEffect(() => { setPathInput(fe.currentPath) }, [fe.currentPath])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setViewportHeight(el.clientHeight))
    ro.observe(el)
    setViewportHeight(el.clientHeight)
    return () => ro.disconnect()
  }, [fe.viewMode])

  useEffect(() => {
    function onDocClick() { setContextMenu(null) }
    document.addEventListener('click', onDocClick)
    return () => document.removeEventListener('click', onDocClick)
  }, [])

  const orderedPaths = useMemo(() => fe.filtered.map((e) => e.path), [fe.filtered])

  const catSummary = useMemo(() => {
    const map: Record<string, { count: number; size: number }> = {}
    for (const e of fe.filtered) {
      if (!map[e.category]) map[e.category] = { count: 0, size: 0 }
      map[e.category].count++
      map[e.category].size += e.size
    }
    return map
  }, [fe.filtered])

  const renderRows = useMemo(() => {
    if (!categoryView) return fe.filtered.map((e) => ({ type: 'row' as const, entry: e }))
    const groups = new Map<string, FileEntry[]>()
    for (const e of fe.filtered) {
      if (!groups.has(e.category)) groups.set(e.category, [])
      groups.get(e.category)!.push(e)
    }
    const rows: Array<{ type: 'header'; category: string; count: number; size: number } | { type: 'row'; entry: FileEntry }> = []
    for (const [cat, items] of groups) {
      rows.push({ type: 'header', category: cat, count: items.length, size: items.reduce((a, b) => a + b.size, 0) })
      for (const e of items) rows.push({ type: 'row', entry: e })
    }
    return rows
  }, [fe.filtered, categoryView])

  const maxSize = useMemo(() => Math.max(1, ...fe.filtered.map((e) => e.size)), [fe.filtered])

  const startIndex = Math.floor(scrollTop / ROW_HEIGHT)
  const visibleCount = Math.ceil(viewportHeight / ROW_HEIGHT) + 8
  const endIndex = Math.min(renderRows.length, startIndex + visibleCount)
  const visibleItems = renderRows.slice(startIndex, endIndex)
  const offsetY = startIndex * ROW_HEIGHT

  function showStatus(msg: string) {
    setStatusMsg(msg)
    setTimeout(() => setStatusMsg(null), 3000)
  }

  async function handleNavigateInput(e: React.FormEvent) {
    e.preventDefault()
    if (pathInput.trim()) fe.navigate(pathInput.trim())
  }

  function handleRowClick(e: React.MouseEvent, entry: FileEntry) {
    fe.toggleSelect(entry.path, e.ctrlKey || e.metaKey, e.shiftKey, orderedPaths)
  }

  function handleRowDoubleClick(entry: FileEntry) {
    if (entry.isDir) fe.navigate(entry.path)
    else window.workbench?.shell.openPath(entry.path)
  }

  function handleContextMenu(e: React.MouseEvent, entry: FileEntry) {
    e.preventDefault()
    if (!fe.selected.has(entry.path)) {
      fe.toggleSelect(entry.path, false, false, orderedPaths)
    }
    setContextMenu({ x: e.clientX, y: e.clientY, entry })
  }

  async function handleOpen(entry: FileEntry) {
    if (entry.isDir) fe.navigate(entry.path)
    else await window.workbench?.shell.openPath(entry.path)
  }

  async function handleReveal(entry: FileEntry) {
    await window.workbench?.shell.revealInExplorer(entry.path)
  }

  async function handleCreateFolder() {
    if (!newFolderName.trim() || !fe.currentPath) return
    const res = await window.workbench?.fs.createFolder(fe.currentPath, newFolderName.trim())
    if (res?.ok) { showStatus('Folder created'); fe.refresh() }
    else showStatus(res?.error || 'Failed')
    setCreateFolderOpen(false)
    setNewFolderName('')
  }

  async function handleRename() {
    if (!renameTarget || !renameName.trim()) return
    const res = await window.workbench?.fs.rename(renameTarget.path, renameName.trim())
    if (res?.ok) { showStatus('Renamed'); fe.refresh() }
    else showStatus(res?.error || 'Failed')
    setRenameOpen(false)
    setRenameTarget(null)
  }

  function openDelete(targets: FileEntry[], permanent = false) {
    setDeleteTargets(targets)
    setPermanentDelete(permanent)
    setDeleteOpen(true)
  }

  async function confirmDelete() {
    let ok = 0
    for (const t of deleteTargets) {
      const res = await window.workbench?.fs.delete(t.path, permanentDelete)
      if (res?.ok) ok++
    }
    showStatus(`Deleted ${ok}/${deleteTargets.length}`)
    fe.refresh()
    fe.clearSelection()
    setDeleteOpen(false)
    setDeleteTargets([])
  }

  async function handleCopyTo() {
    const dest = await window.workbench?.dialog.pickFolder()
    if (!dest) return
    const targets = fe.filtered.filter((e) => fe.selected.has(e.path))
    let ok = 0
    for (const t of targets) {
      const res = await window.workbench?.fs.copy(t.path, dest)
      if (res?.ok) ok++
    }
    showStatus(`Copied ${ok}/${targets.length}`)
  }

  async function handleMoveTo() {
    const dest = await window.workbench?.dialog.pickFolder()
    if (!dest) return
    const targets = fe.filtered.filter((e) => fe.selected.has(e.path))
    let ok = 0
    for (const t of targets) {
      const res = await window.workbench?.fs.move(t.path, dest)
      if (res?.ok) ok++
    }
    showStatus(`Moved ${ok}/${targets.length}`)
    fe.refresh()
    fe.clearSelection()
  }

  const selectedEntries = fe.filtered.filter((e) => fe.selected.has(e.path))

  return (
    <div className="flex h-full flex-col bg-background text-foreground">
      {/* Address bar + toolbar */}
      <div className="flex shrink-0 flex-col gap-2 border-b border-border bg-surface/60 px-3 py-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" onClick={fe.goBack} disabled={fe.historyIndex <= 0} title="Back"><ArrowLeft className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" onClick={fe.goForward} disabled={fe.historyIndex >= fe.history.length - 1} title="Forward"><ArrowRight className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" onClick={fe.goUp} title="Up"><ArrowUp className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" onClick={fe.refresh} title="Refresh"><RefreshCw className="h-4 w-4" /></Button>
          </div>
          <form onSubmit={handleNavigateInput} className="flex min-w-0 flex-1 items-center gap-2">
            <Input
              value={pathInput}
              onChange={(e) => setPathInput(e.target.value)}
              className="h-8 font-mono text-xs"
              placeholder="Path..."
            />
          </form>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="outline" onClick={async () => {
              if (!fe.currentPath) return
              const res = await window.workbench?.fs.scan(fe.currentPath)
              if (res?.ok) { setScanResult(res); setScanOpen(true) }
              else showStatus(res?.error || 'Scan failed')
            }} title="Scan folder">
              <Search className="h-3.5 w-3.5" /> Scan
            </Button>
            <Button size="sm" variant="outline" onClick={() => fe.calculateFolderSizes()} title="Calculate folder sizes">
              <Folder className="h-3.5 w-3.5" /> Sizes
            </Button>
            <Button size="sm" variant="outline" onClick={() => setCreateFolderOpen(true)} title="New Folder">
              <FolderPlus className="h-3.5 w-3.5" /> New
            </Button>
          </div>
        </div>

        {/* Breadcrumbs */}
        <div className="flex items-center gap-1 overflow-x-auto text-xs">
          {(() => {
            const parts = fe.currentPath.split(/(?<=[\\/])/).filter(Boolean)
            // reconstruct cumulative
            let cum = ''
            const crumbs: { label: string; path: string }[] = []
            for (const raw of parts) {
              cum += raw
              crumbs.push({ label: raw.replace(/[\\/]/g, ''), path: cum })
            }
            return crumbs.map((c, i) => (
              <button
                key={i}
                type="button"
                onClick={() => fe.navigate(c.path)}
                className="shrink-0 rounded px-1.5 py-0.5 text-muted hover:bg-surface-elevated hover:text-foreground"
              >
                {i === 0 ? c.label + (c.path.endsWith('\\') ? '' : '') : c.label}
                {i < crumbs.length - 1 && <span className="ml-1 text-muted/50">/</span>}
              </button>
            ))
          })()}
        </div>

        {/* Toolbar row */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-border bg-background/60 p-0.5">
            <button type="button" onClick={() => fe.setViewMode('list')} className={`rounded-md p-1.5 ${fe.viewMode === 'list' ? 'bg-accent/15 text-accent' : 'text-muted hover:text-foreground'}`} title="List"><List className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => fe.setViewMode('grid')} className={`rounded-md p-1.5 ${fe.viewMode === 'grid' ? 'bg-accent/15 text-accent' : 'text-muted hover:text-foreground'}`} title="Grid"><Grid3X3 className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => fe.setViewMode('details')} className={`rounded-md p-1.5 ${fe.viewMode === 'details' ? 'bg-accent/15 text-accent' : 'text-muted hover:text-foreground'}`} title="Details"><Table2 className="h-3.5 w-3.5" /></button>
          </div>

          <select
            value={fe.sortKey}
            onChange={(e) => fe.setSortKey(e.target.value as any)}
            className="h-8 rounded-lg border border-border bg-background/60 px-2 text-xs text-foreground"
          >
            <option value="name">Name</option>
            <option value="size">Size</option>
            <option value="modifiedAt">Modified</option>
            <option value="createdAt">Created</option>
            <option value="ext">Type</option>
            <option value="category">Category</option>
          </select>
          <Button size="sm" variant="outline" onClick={() => fe.setSortDir(fe.sortDir === 'asc' ? 'desc' : 'asc')}>
            {fe.sortDir === 'asc' ? 'Asc' : 'Desc'}
          </Button>
          <label className="flex items-center gap-1.5 text-xs text-muted">
            <input type="checkbox" checked={fe.foldersFirst} onChange={(e) => fe.setFoldersFirst(e.target.checked)} />
            Folders first
          </label>
          <label className="flex items-center gap-1.5 text-xs text-muted">
            <input type="checkbox" checked={categoryView} onChange={(e) => setCategoryView(e.target.checked)} />
            Category view
          </label>
          <label className="flex items-center gap-1.5 text-xs text-muted">
            <input type="checkbox" checked={fe.includeHidden} onChange={(e) => fe.setIncludeHidden(e.target.checked)} />
            Hidden
          </label>

          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <Input value={fe.searchQuery} onChange={(e) => fe.setSearchQuery(e.target.value)} placeholder="Filter by name..." className="h-8 pl-8 text-xs" />
          </div>
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <Input value={fe.deepQuery} onChange={(e) => fe.setDeepQuery(e.target.value)} placeholder="Deep search (recursive)..." className="h-8 pl-8 text-xs" />
            {fe.deepSearching && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted">...</span>}
          </div>
        </div>

        {/* Category chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {Object.keys(CATEGORY_COLOR).map((cat) => {
            const active = fe.categories.has(cat)
            return (
              <button
                key={cat}
                type="button"
                onClick={() => fe.toggleCategory(cat)}
                className={`rounded-full border px-2 py-0.5 text-[11px] transition-colors ${active ? 'border-accent/40 bg-accent/15 text-accent' : 'border-border text-muted hover:text-foreground'}`}
              >
                {cat}{catSummary[cat] ? ` ${formatBytes(catSummary[cat].size)}` : ''}
              </button>
            )
          })}
          {fe.categories.size > 0 && (
            <button type="button" onClick={() => fe.setCategories(new Set())} className="text-[11px] text-muted hover:text-foreground">Clear</button>
          )}
          <div className="ml-auto flex items-center gap-2 text-[11px] text-muted">
            <span>Size:</span>
            <Input type="number" placeholder="min KB" className="h-7 w-20 text-xs" onChange={(e) => fe.setSizeMin(e.target.value ? Number(e.target.value) * 1024 : null)} />
            <Input type="number" placeholder="max KB" className="h-7 w-20 text-xs" onChange={(e) => fe.setSizeMax(e.target.value ? Number(e.target.value) * 1024 : null)} />
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex min-h-0 flex-1">
        {/* Sidebar */}
        <aside className="hidden md:flex w-56 shrink-0 flex-col gap-3 border-r border-border bg-surface/40 p-3 overflow-y-auto">
          <div>
            <div className="mb-1.5 text-[10px] font-mono uppercase tracking-wider text-muted">Drives</div>
            <div className="space-y-0.5">
              {fe.drives.map((d) => (
                <button key={d} type="button" onClick={() => fe.navigate(d)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted hover:bg-surface-elevated hover:text-foreground">
                  <HardDrive className="h-3.5 w-3.5" /> {d}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-muted">
              <span>Favorites</span>
              <button type="button" onClick={() => fe.addFavorite(fe.currentPath)} title="Add current" className="hover:text-foreground"><Star className="h-3 w-3" /></button>
            </div>
            <div className="space-y-0.5">
              {fe.favorites.map((f) => (
                <div key={f} className="group flex items-center gap-1">
                  <button type="button" onClick={() => fe.navigate(f)} className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted hover:bg-surface-elevated hover:text-foreground">
                    <Folder className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{baseName(f) || f}</span>
                  </button>
                  <button type="button" onClick={() => fe.removeFavorite(f)} className="opacity-0 group-hover:opacity-100 text-muted hover:text-red-400"><X className="h-3 w-3" /></button>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-[10px] font-mono uppercase tracking-wider text-muted">Quick</div>
            <div className="space-y-0.5">
              <button type="button" onClick={() => window.workbench?.fs.home().then((p) => p && fe.navigate(p))} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted hover:bg-surface-elevated hover:text-foreground">
                <Home className="h-3.5 w-3.5" /> Home
              </button>
            </div>
          </div>
        </aside>

        {/* File list */}
        <div className="relative flex min-w-0 flex-1 flex-col">
          {fe.loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60 text-sm text-muted">Loading…</div>
          )}
          {fe.error && (
            <div className="m-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">{fe.error}</div>
          )}

          {fe.viewMode === 'grid' ? (
            <div className="flex-1 overflow-y-auto p-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {fe.filtered.map((e) => (
                  <button
                    key={e.path}
                    type="button"
                    onClick={(ev) => handleRowClick(ev, e)}
                    onDoubleClick={() => handleRowDoubleClick(e)}
                    onContextMenu={(ev) => handleContextMenu(ev, e)}
                    className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 text-center transition-colors ${fe.selected.has(e.path) ? 'border-accent/50 bg-accent/10' : 'border-border bg-surface/40 hover:border-accent/30'}`}
                  >
                    {e.isDir ? <Folder className="h-8 w-8 text-accent" /> : <File className="h-8 w-8 text-muted" />}
                    <span className="w-full truncate text-[11px] text-foreground">{e.name}</span>
                    {!e.isDir && <span className="font-mono text-[10px] text-muted">{formatBytes(e.size)}</span>}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div
              ref={containerRef}
              className="flex-1 overflow-y-auto"
              onScroll={(e) => setScrollTop((e.target as HTMLDivElement).scrollTop)}
            >
              {/* Header */}
              <div className="sticky top-0 z-10 flex h-8 items-center border-b border-border bg-surface/90 px-3 text-[11px] font-medium text-muted backdrop-blur-sm">
                <button type="button" onClick={() => { if (fe.sortKey === 'name') fe.setSortDir(fe.sortDir === 'asc' ? 'desc' : 'asc'); else { fe.setSortKey('name'); fe.setSortDir('asc') } }} className="min-w-0 flex-1 text-left hover:text-foreground">Name {fe.sortKey === 'name' ? (fe.sortDir === 'asc' ? '▲' : '▼') : ''}</button>
                <button type="button" onClick={() => { if (fe.sortKey === 'category') fe.setSortDir(fe.sortDir === 'asc' ? 'desc' : 'asc'); else { fe.setSortKey('category'); fe.setSortDir('asc') } }} className="w-28 shrink-0 text-left hover:text-foreground">Category {fe.sortKey === 'category' ? (fe.sortDir === 'asc' ? '▲' : '▼') : ''}</button>
                <button type="button" onClick={() => { if (fe.sortKey === 'size') fe.setSortDir(fe.sortDir === 'asc' ? 'desc' : 'asc'); else { fe.setSortKey('size'); fe.setSortDir('desc') } }} className="w-24 shrink-0 pr-3 text-right hover:text-foreground">Size {fe.sortKey === 'size' ? (fe.sortDir === 'asc' ? '▲' : '▼') : ''}</button>
                <button type="button" onClick={() => { if (fe.sortKey === 'modifiedAt') fe.setSortDir(fe.sortDir === 'asc' ? 'desc' : 'asc'); else { fe.setSortKey('modifiedAt'); fe.setSortDir('desc') } }} className="w-40 shrink-0 text-left hover:text-foreground">Modified {fe.sortKey === 'modifiedAt' ? (fe.sortDir === 'asc' ? '▲' : '▼') : ''}</button>
                <div className="w-8 shrink-0" />
              </div>
              <div style={{ height: renderRows.length * ROW_HEIGHT, position: 'relative' }}>
                <div style={{ transform: `translateY(${offsetY}px)`, position: 'absolute', top: 0, left: 0, right: 0 }}>
                  {visibleItems.map((row, idx) => {
                    if (row.type === 'header') {
                      return (
                        <div
                          key={`h-${row.category}-${idx}`}
                          className="flex h-[34px] items-center border-b border-border/60 bg-surface/70 px-3 text-xs font-semibold"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CATEGORY_COLOR[row.category] || '#94a3b8' }} />
                            <span className="text-foreground">{row.category}</span>
                            <Badge variant="muted">{row.count}</Badge>
                          </div>
                          <div className="w-28 shrink-0" />
                          <div className="w-24 shrink-0 text-right font-mono text-muted">{formatBytes(row.size)}</div>
                          <div className="w-40 shrink-0" />
                          <div className="w-8 shrink-0" />
                        </div>
                      )
                    }
                    const e = row.entry
                    return (
                    <div
                      key={e.path}
                      onClick={(ev) => handleRowClick(ev, e)}
                      onDoubleClick={() => handleRowDoubleClick(e)}
                      onContextMenu={(ev) => handleContextMenu(ev, e)}
                      className={`flex h-[34px] items-center border-b border-border/60 px-3 text-xs cursor-pointer ${fe.selected.has(e.path) ? 'bg-accent/10' : 'hover:bg-surface-elevated/60'}`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        {e.isDir ? <Folder className="h-3.5 w-3.5 shrink-0 text-accent" /> : <File className="h-3.5 w-3.5 shrink-0 text-muted" />}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-foreground">{e.name}</div>
                          <div className="h-1 w-full max-w-[120px] overflow-hidden rounded-full bg-surface-elevated">
                            <div className="h-full bg-accent/60" style={{ width: `${Math.max(2, (e.size / maxSize) * 100)}%` }} />
                          </div>
                        </div>
                        {e.isHidden && <Badge variant="muted">hidden</Badge>}
                      </div>
                      <div className="w-28 shrink-0">
                        <button
                          type="button"
                          onClick={(ev) => { ev.stopPropagation(); setCategoryTarget(e); setCategoryValue(e.category); setCategoryOpen(true) }}
                          className="inline-flex items-center gap-1.5 rounded px-1 py-0.5 hover:bg-surface-elevated"
                          title="Change category"
                        >
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_COLOR[e.category] || '#94a3b8' }} />
                          <span className="text-muted">{e.category}</span>
                        </button>
                      </div>
                      <div className="w-24 shrink-0 pr-3 text-right font-mono text-muted">{e.isDir && e.size === 0 ? '—' : formatBytes(e.size)}</div>
                      <div className="w-40 shrink-0 text-muted">{formatDate(e.modifiedAt)}</div>
                      <div className="flex w-8 shrink-0 items-center justify-end">
                        <button type="button" onClick={(ev) => { ev.stopPropagation(); setContextMenu({ x: ev.clientX, y: ev.clientY, entry: e }) }} className="rounded p-1 text-muted hover:text-foreground">
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    )
                  })}
                </div>
              </div>
              {fe.filtered.length === 0 && !fe.loading && (
                <div className="flex h-40 items-center justify-center text-sm text-muted">Empty folder</div>
              )}
            </div>
          )}
        </div>

        {/* Preview pane */}
        {fe.previewPath && (
          <aside className="hidden lg:flex w-80 shrink-0 flex-col border-l border-border bg-surface/40 p-3 overflow-y-auto">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">Preview</span>
              <button type="button" onClick={() => fe.setPreviewPath(null)} className="text-muted hover:text-foreground"><X className="h-3.5 w-3.5" /></button>
            </div>
            {fe.previewLoading && <div className="text-xs text-muted">Loading preview…</div>}
            {!fe.previewLoading && fe.preview && (
              <div className="space-y-3">
                {fe.preview.kind === 'image' && fe.preview.dataUrl && (
                  <img src={fe.preview.dataUrl} alt="" className="max-h-48 w-full rounded-md border border-border object-contain bg-background/60" />
                )}
                {fe.preview.kind === 'text' && (
                  <pre className="max-h-64 overflow-auto rounded-md border border-border bg-background/60 p-2 text-[11px] text-foreground whitespace-pre-wrap">{fe.preview.text}</pre>
                )}
                {fe.preview.kind === 'error' && <div className="text-xs text-red-400">{fe.preview.error}</div>}
              </div>
            )}
            {(() => {
              const e = fe.filtered.find((x) => x.path === fe.previewPath)
              if (!e) return null
              return (
                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="font-medium text-foreground break-all">{e.name}</div>
                  <div className="text-muted break-all">{e.path}</div>
                  <div className="grid grid-cols-2 gap-1 text-muted">
                    <span>Category</span><span className="text-foreground">{e.category}</span>
                    <span>Size</span><span className="text-foreground">{e.isDir ? '—' : formatBytes(e.size)}</span>
                    <span>Type</span><span className="text-foreground">{e.ext || (e.isDir ? 'Folder' : '—')}</span>
                    <span>Modified</span><span className="text-foreground">{formatDate(e.modifiedAt)}</span>
                    <span>Created</span><span className="text-foreground">{formatDate(e.createdAt)}</span>
                  </div>
                  {e.isDir && (
                    <Button size="sm" variant="outline" className="mt-2 w-full" onClick={async () => {
                      const res = await window.workbench?.fs.folderSize(e.path)
                      if (res?.ok) showStatus(`${baseName(e.path)} total: ${formatBytes(res.size || 0)}`)
                    }}>
                      Calculate folder size
                    </Button>
                  )}
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => handleOpen(e)}><Eye className="h-3.5 w-3.5" /> Open</Button>
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => handleReveal(e)}><Download className="h-3.5 w-3.5" /> Reveal</Button>
                  </div>
                  <Button size="sm" variant="destructive" className="w-full" onClick={() => openDelete([e])}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              )
            })()}
          </aside>
        )}
      </div>

      {/* Status bar */}
      <div className="flex shrink-0 items-center justify-between border-t border-border bg-surface/60 px-3 py-1.5 text-[11px] text-muted">
        <span>
          {fe.filtered.length} items{fe.sizesLoading ? ' · calculating folder sizes…' : ''}
          {fe.deepResults ? ' (deep search)' : ''}
          {fe.selected.size > 0 ? ` · ${fe.selected.size} selected (${formatBytes(fe.selectedSize)})` : ''}
        </span>
        <span>
          {statusMsg ? <span className="text-accent">{statusMsg}</span> : `Total size: ${formatBytes(fe.totalSize)}`}
        </span>
      </div>

      {/* Context menu */}
      {contextMenu && (
        <div
          className="fixed z-50 min-w-[180px] rounded-lg border border-border bg-surface p-1 shadow-xl"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          {[
            { label: 'Open', icon: Eye, action: () => handleOpen(contextMenu.entry) },
            { label: 'Reveal in Explorer', icon: Download, action: () => handleReveal(contextMenu.entry) },
            { label: 'Preview', icon: Eye, action: () => fe.setPreviewPath(contextMenu.entry.path) },
            { label: 'Set category', icon: Folder, action: () => { setCategoryTarget(contextMenu.entry); setCategoryValue(contextMenu.entry.category); setCategoryOpen(true) } },
            { label: 'Rename', icon: Pencil, action: () => { setRenameTarget(contextMenu.entry); setRenameName(contextMenu.entry.name); setRenameOpen(true) } },
            { label: 'Copy to…', icon: Copy, action: handleCopyTo },
            { label: 'Move to…', icon: Copy, action: handleMoveTo },
            { label: 'Add to favorites', icon: Star, action: () => fe.addFavorite(contextMenu.entry.path) },
            { label: 'Delete', icon: Trash2, action: () => openDelete(selectedEntries.length ? selectedEntries : [contextMenu.entry]) },
          ].map((m) => {
            const Icon = m.icon
            return (
              <button
                key={m.label}
                type="button"
                onClick={() => { m.action(); setContextMenu(null) }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-foreground hover:bg-surface-elevated"
              >
                <Icon className="h-3.5 w-3.5 text-muted" /> {m.label}
              </button>
            )
          })}
        </div>
      )}

      {/* Create folder dialog */}
      <Dialog open={createFolderOpen} onOpenChange={setCreateFolderOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Folder</DialogTitle></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleCreateFolder() }} className="space-y-3">
            <Input value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} placeholder="Folder name" autoFocus />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setCreateFolderOpen(false)}>Cancel</Button>
              <Button type="submit">Create</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Rename dialog */}
      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Rename</DialogTitle></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleRename() }} className="space-y-3">
            <Input value={renameName} onChange={(e) => setRenameName(e.target.value)} autoFocus />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setRenameOpen(false)}>Cancel</Button>
              <Button type="submit">Rename</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Scan result dialog */}
      <Dialog open={scanOpen} onOpenChange={setScanOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Folder Scan: {fe.currentPath}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {scanResult && (
              <>
                <div className="text-xs text-muted">
                  {scanResult.totalFiles} files in {scanResult.totalDirs} folders · Total {formatBytes(scanResult.totalSize || 0)}
                </div>
                <div className="space-y-1.5">
                  {Object.entries(scanResult.categories || {}).sort((a:any,b:any)=>b[1].size-a[1].size).map(([cat, info]: any) => (
                    <div key={cat} className="flex items-center justify-between rounded-md border border-border bg-background/50 px-3 py-1.5 text-xs">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_COLOR[cat] || '#94a3b8' }} />
                        {cat}
                      </span>
                      <span className="font-mono text-muted">{info.count} files · {formatBytes(info.size)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
            <div className="flex justify-end">
              <Button type="button" variant="ghost" onClick={() => setScanOpen(false)}>Close</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Set category dialog */}
      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Set category</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="text-xs text-muted break-all">{categoryTarget?.path}</div>
            <select
              value={categoryValue}
              onChange={(e) => setCategoryValue(e.target.value)}
              className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-sm text-foreground"
            >
              {Object.keys(CATEGORY_COLOR).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setCategoryOpen(false)}>Cancel</Button>
              <Button type="button" onClick={() => {
                if (categoryTarget) fe.setCustomCategory(categoryTarget.path, categoryValue)
                setCategoryOpen(false)
              }}>Apply</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete {deleteTargets.length} item(s)?</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted">
              {permanentDelete ? 'This will permanently delete the selected items.' : 'Items will be moved to the Recycle Bin when possible.'}
            </p>
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={permanentDelete} onChange={(e) => setPermanentDelete(e.target.checked)} />
              Permanent delete
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setDeleteOpen(false)}>Cancel</Button>
              <Button type="button" variant="destructive" onClick={confirmDelete}>Delete</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}