import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FileEntry, SortDir, SortKey, ViewMode } from '@/types/workspace'
import { parentPath } from '@/lib/format'

export function useFileExplorer() {
  const [currentPath, setCurrentPath] = useState<string>('')
  const [entries, setEntries] = useState<FileEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [includeHidden, setIncludeHidden] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [foldersFirst, setFoldersFirst] = useState(true)

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [lastSelected, setLastSelected] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [deepQuery, setDeepQuery] = useState('')
  const [deepResults, setDeepResults] = useState<FileEntry[] | null>(null)
  const [deepSearching, setDeepSearching] = useState(false)

  const [categories, setCategories] = useState<Set<string>>(new Set())
  const [sizeMin, setSizeMin] = useState<number | null>(null)
  const [sizeMax, setSizeMax] = useState<number | null>(null)

  const [previewPath, setPreviewPath] = useState<string | null>(null)
  const [preview, setPreview] = useState<any>(null)
  const [previewLoading, setPreviewLoading] = useState(false)

  const [drives, setDrives] = useState<string[]>([])
  const [favorites, setFavorites] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('profiler:favorites') || '[]') } catch { return [] }
  })
  const [folderSizes, setFolderSizes] = useState<Record<string, number>>({})
  const [sizesLoading, setSizesLoading] = useState(false)
  const [customCategories, setCustomCategories] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem('profiler:categories') || '{}') } catch { return {} }
  })

  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)

  const loadDir = useCallback(async (dirPath: string, push = true) => {
    setLoading(true)
    setError(null)
    setEntries([])
    setSelected(new Set())
    setLastSelected(null)
    setPreviewPath(null)
    setDeepResults(null)
    setDeepQuery('')
    setSearchQuery('')
    try {
      const res = await window.workbench?.fs.listDir(dirPath, { includeHidden })
      if (!res || !res.ok) {
        setError(res?.error || 'Failed to read folder')
        setLoading(false)
        return
      }
      setEntries(res.items)
      setFolderSizes({})
      setCurrentPath(dirPath)
      if (push) {
        setHistory((prev) => [...prev.slice(0, historyIndex + 1), dirPath])
        setHistoryIndex((i) => i + 1)
      }
    } catch (e) {
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }, [includeHidden, historyIndex])

  const navigate = useCallback((p: string, push = true) => {
    loadDir(p, push)
  }, [loadDir])

  const goUp = useCallback(() => {
    if (!currentPath) return
    const p = parentPath(currentPath)
    if (p && p !== currentPath) navigate(p)
  }, [currentPath, navigate])

  const goBack = useCallback(() => {
    if (historyIndex <= 0) return
    const p = history[historyIndex - 1]
    setHistoryIndex(historyIndex - 1)
    loadDir(p, false)
  }, [history, historyIndex, loadDir])

  const goForward = useCallback(() => {
    if (historyIndex >= history.length - 1) return
    const p = history[historyIndex + 1]
    setHistoryIndex(historyIndex + 1)
    loadDir(p, false)
  }, [history, historyIndex, loadDir])

  const refresh = useCallback(() => {
    if (currentPath) loadDir(currentPath, false)
  }, [currentPath, loadDir])

  // reload when includeHidden changes
  useEffect(() => {
    if (currentPath) loadDir(currentPath, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includeHidden])

  const calculateFolderSizes = useCallback(() => {
    if (!currentPath) return
    setSizesLoading(true)
    setFolderSizes({})
    const offSize = window.workbench?.fs.onFolderSize((p) => {
      if (p.dirPath !== currentPath) return
      setFolderSizes((prev) => ({ ...prev, [p.folderPath]: p.size }))
    })
    const offDone = window.workbench?.fs.onFolderSizesDone((p) => {
      if (p.dirPath !== currentPath) return
      setSizesLoading(false)
      offSize?.()
      offDone?.()
    })
    window.workbench?.fs.calculateFolderSizes(currentPath)
  }, [currentPath])

  // auto-calculate when sorting by size and no sizes yet
  useEffect(() => {
    if (sortKey === 'size' && Object.keys(folderSizes).length === 0 && entries.some((e) => e.isDir)) {
      calculateFolderSizes()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortKey, currentPath])

  useEffect(() => {
    if (!window.workbench?.fs) return
    window.workbench.fs.home().then((p) => {
      if (p) loadDir(p, true)
    })
    window.workbench.fs.drives().then(setDrives)
  }, [])

  useEffect(() => {
    localStorage.setItem('profiler:favorites', JSON.stringify(favorites))
  }, [favorites])
  useEffect(() => {
    localStorage.setItem('profiler:categories', JSON.stringify(customCategories))
  }, [customCategories])

  // preview
  useEffect(() => {
    if (!previewPath) { setPreview(null); return }
    let cancelled = false
    setPreviewLoading(true)
    window.workbench?.fs.readPreview(previewPath).then((res) => {
      if (cancelled) return
      if (res && res.ok) setPreview({ kind: res.kind, text: res.text, dataUrl: res.dataUrl, truncated: res.truncated })
      else setPreview({ kind: 'error', error: res?.error })
      setPreviewLoading(false)
    })
    return () => { cancelled = true }
  }, [previewPath])

  // deep search debounce
  useEffect(() => {
    if (!deepQuery.trim()) { setDeepResults(null); setDeepSearching(false); return }
    const t = setTimeout(async () => {
      if (!currentPath) return
      setDeepSearching(true)
      try {
        const res = await window.workbench?.fs.search(currentPath, deepQuery, { maxResults: 2000, includeHidden })
        if (res && res.ok) setDeepResults(res.items)
        else setDeepResults([])
      } finally {
        setDeepSearching(false)
      }
    }, 400)
    return () => clearTimeout(t)
  }, [deepQuery, currentPath, includeHidden])

  const toggleCategory = useCallback((cat: string) => {
    setCategories((prev) => {
      const next = new Set(prev)
      if (next.has(cat)) next.delete(cat)
      else next.add(cat)
      return next
    })
  }, [])

  const setCustomCategory = useCallback((p: string, cat: string) => {
    setCustomCategories((prev) => ({ ...prev, [p]: cat }))
  }, [])

  const filtered = useMemo(() => {
    const source = (deepResults ?? entries).map((e) =>
      customCategories[e.path] ? { ...e, category: customCategories[e.path] } : e,
    )
    let list = source
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter((e) => e.name.toLowerCase().includes(q))
    }
    if (categories.size > 0) {
      list = list.filter((e) => categories.has(e.category))
    }
    const sizeOf = (e: FileEntry) => (e.isDir ? (folderSizes[e.path] ?? e.size) : e.size)
    if (sizeMin !== null) list = list.filter((e) => sizeOf(e) >= sizeMin)
    if (sizeMax !== null) list = list.filter((e) => sizeOf(e) <= sizeMax)

    const sorted = [...list].sort((a, b) => {
      if (foldersFirst && a.isDir !== b.isDir) return a.isDir ? -1 : 1
      let cmp = 0
      switch (sortKey) {
        case 'name': cmp = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }); break
        case 'size': cmp = sizeOf(a) - sizeOf(b); break
        case 'modifiedAt': cmp = new Date(a.modifiedAt).getTime() - new Date(b.modifiedAt).getTime(); break
        case 'createdAt': cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(); break
        case 'ext': cmp = a.ext.localeCompare(b.ext); break
        case 'category': cmp = a.category.localeCompare(b.category); break
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
    return sorted.map((e) =>
      e.isDir && folderSizes[e.path] ? { ...e, size: folderSizes[e.path] } : e,
    )
  }, [entries, deepResults, searchQuery, categories, sizeMin, sizeMax, sortKey, sortDir, foldersFirst, folderSizes, customCategories])

  const selectedSize = useMemo(() => {
    let t = 0
    for (const e of filtered) if (selected.has(e.path)) t += e.size
    return t
  }, [filtered, selected])

  const totalSize = useMemo(() => filtered.reduce((a, b) => a + (b.isDir ? 0 : b.size), 0), [filtered])

  const toggleSelect = useCallback((path: string, multi: boolean, range: boolean, orderedPaths: string[]) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (range && lastSelected) {
        const start = orderedPaths.indexOf(lastSelected)
        const end = orderedPaths.indexOf(path)
        if (start >= 0 && end >= 0) {
          const [lo, hi] = start < end ? [start, end] : [end, start]
          if (!multi) next.clear()
          for (let i = lo; i <= hi; i++) next.add(orderedPaths[i])
          return next
        }
      }
      if (multi) {
        if (next.has(path)) next.delete(path)
        else next.add(path)
      } else {
        next.clear()
        next.add(path)
      }
      return next
    })
    setLastSelected(path)
  }, [lastSelected])

  const selectAll = useCallback(() => {
    setSelected(new Set(filtered.map((e) => e.path)))
  }, [filtered])

  const clearSelection = useCallback(() => setSelected(new Set()), [])

  const addFavorite = useCallback((p: string) => {
    setFavorites((prev) => (prev.includes(p) ? prev : [...prev, p]))
  }, [])
  const removeFavorite = useCallback((p: string) => {
    setFavorites((prev) => prev.filter((x) => x !== p))
  }, [])

  return {
    currentPath, entries, loading, error,
    includeHidden, setIncludeHidden,
    viewMode, setViewMode,
    sortKey, setSortKey, sortDir, setSortDir, foldersFirst, setFoldersFirst,
    selected, toggleSelect, selectAll, clearSelection,
    searchQuery, setSearchQuery,
    deepQuery, setDeepQuery, deepResults, deepSearching,
    categories, toggleCategory, setCategories,
    sizeMin, setSizeMin, sizeMax, setSizeMax,
    previewPath, setPreviewPath, preview, previewLoading,
    drives, favorites, addFavorite, removeFavorite,
    history, historyIndex, navigate, goUp, goBack, goForward, refresh,
    filtered, selectedSize, totalSize,
    sizesLoading, setCustomCategory, calculateFolderSizes,
  }
}