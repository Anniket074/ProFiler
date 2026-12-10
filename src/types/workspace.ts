export interface FileEntry {
  name: string
  path: string
  isDir: boolean
  size: number
  modifiedAt: string
  createdAt: string
  ext: string
  category: string
  isHidden: boolean
  isSymlink: boolean
}

export type SortKey = 'name' | 'size' | 'modifiedAt' | 'createdAt' | 'ext' | 'category'
export type SortDir = 'asc' | 'desc'
export type ViewMode = 'list' | 'grid' | 'details'

export const CATEGORIES = [
  'Folders',
  'Images',
  'Videos',
  'Audio',
  'Documents',
  'Archives',
  'Code',
  'Executables',
  'Other',
] as const
export type Category = (typeof CATEGORIES)[number]

export const CATEGORY_COLOR: Record<string, string> = {
  Folders: '#38bdf8',
  Images: '#a78bfa',
  Videos: '#f472b6',
  Audio: '#fb923c',
  Documents: '#34d399',
  Archives: '#fbbf24',
  Code: '#60a5fa',
  Executables: '#f87171',
  Other: '#94a3b8',
}

declare global {
  interface Window {
    workbench?: {
      window: {
        minimize: () => Promise<void>
        maximize: () => Promise<boolean>
        close: () => Promise<void>
        quit: () => Promise<void>
        isMaximized: () => Promise<boolean>
        onMaximizedChange: (cb: (v: boolean) => void) => () => void
      }
      dialog: {
        pickFile: () => Promise<string | null>
        pickFolder: () => Promise<string | null>
      }
      shell: {
        openPath: (p: string) => Promise<{ ok: boolean; error?: string }>
        revealInExplorer: (p: string) => Promise<{ ok: boolean }>
        openExternal: (u: string) => Promise<{ ok: boolean }>
      }
      fs: {
        drives: () => Promise<string[]>
        home: () => Promise<string>
        listDir: (dirPath: string, opts?: { includeHidden?: boolean }) => Promise<{ ok: boolean; items: FileEntry[]; error?: string }>
        stat: (p: string) => Promise<{ ok: boolean; size?: number; modifiedAt?: string; createdAt?: string; isDir?: boolean; error?: string }>
        folderSize: (p: string) => Promise<{ ok: boolean; size?: number; error?: string }>
        readPreview: (p: string, maxBytes?: number) => Promise<{ ok: boolean; kind?: 'image' | 'text'; dataUrl?: string; text?: string; truncated?: boolean; error?: string }>
        search: (root: string, query: string, opts?: { maxResults?: number; includeHidden?: boolean; extensions?: string[] }) => Promise<{ ok: boolean; items: FileEntry[]; scanned?: number; error?: string }>
        scan: (dirPath: string) => Promise<{ ok: boolean; categories?: Record<string, { count: number; size: number }>; totalFiles?: number; totalDirs?: number; totalSize?: number; scanned?: number; error?: string }>
        folderSizes: (dirPath: string) => Promise<{ ok: boolean; sizes?: Record<string, number>; error?: string }>
        calculateFolderSizes: (dirPath: string) => Promise<{ ok: boolean; error?: string }>
        onFolderSize: (cb: (payload: { dirPath: string; folderPath: string; size: number; approximate?: boolean }) => void) => () => void
        onFolderSizesDone: (cb: (payload: { dirPath: string; error?: string }) => void) => () => void
        createFolder: (parent: string, name: string) => Promise<{ ok: boolean; path?: string; error?: string }>
        rename: (p: string, newName: string) => Promise<{ ok: boolean; path?: string; error?: string }>
        delete: (p: string, permanent?: boolean) => Promise<{ ok: boolean; error?: string }>
        copy: (src: string, destDir: string) => Promise<{ ok: boolean; path?: string; error?: string }>
        move: (src: string, destDir: string) => Promise<{ ok: boolean; path?: string; error?: string }>
      }
      app: {
        getInfo: () => Promise<{ platform: string; version: string }>
      }
    }
  }
}