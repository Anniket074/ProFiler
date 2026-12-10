import { contextBridge, ipcRenderer } from 'electron'

const api = {
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    quit: () => ipcRenderer.invoke('window:quit'),
    isMaximized: (): Promise<boolean> => ipcRenderer.invoke('window:isMaximized'),
    onMaximizedChange: (cb: (v: boolean) => void) => {
      const l = (_e: any, v: boolean) => cb(v)
      ipcRenderer.on('window:maximized', l)
      return () => ipcRenderer.removeListener('window:maximized', l)
    },
  },
  dialog: {
    pickFile: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickFile'),
    pickFolder: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickFolder'),
  },
  shell: {
    openPath: (p: string): Promise<{ ok: boolean; error?: string }> => ipcRenderer.invoke('shell:openPath', p),
    revealInExplorer: (p: string): Promise<{ ok: boolean }> => ipcRenderer.invoke('shell:revealInExplorer', p),
    openExternal: (u: string): Promise<{ ok: boolean }> => ipcRenderer.invoke('shell:openExternal', u),
  },
  fs: {
    drives: (): Promise<string[]> => ipcRenderer.invoke('fs:drives'),
    home: (): Promise<string> => ipcRenderer.invoke('fs:home'),
    listDir: (dirPath: string, opts?: { includeHidden?: boolean }) =>
      ipcRenderer.invoke('fs:listDir', dirPath, opts),
    stat: (p: string) => ipcRenderer.invoke('fs:stat', p),
    folderSize: (p: string) => ipcRenderer.invoke('fs:folderSize', p),
    readPreview: (p: string, maxBytes?: number) => ipcRenderer.invoke('fs:readPreview', p, maxBytes),
    search: (root: string, query: string, opts?: { maxResults?: number; includeHidden?: boolean; extensions?: string[] }) =>
      ipcRenderer.invoke('fs:search', root, query, opts),
    scan: (dirPath: string) => ipcRenderer.invoke('fs:scan', dirPath),
    folderSizes: (dirPath: string) => ipcRenderer.invoke('fs:folderSizes', dirPath),
    calculateFolderSizes: (dirPath: string) => ipcRenderer.invoke('fs:calculateFolderSizes', dirPath),
    onFolderSize: (cb: (payload: { dirPath: string; folderPath: string; size: number; approximate?: boolean }) => void) => {
      const l = (_e: any, p: any) => cb(p)
      ipcRenderer.on('fs:folderSize', l)
      return () => ipcRenderer.removeListener('fs:folderSize', l)
    },
    onFolderSizesDone: (cb: (payload: { dirPath: string; error?: string }) => void) => {
      const l = (_e: any, p: any) => cb(p)
      ipcRenderer.on('fs:folderSizesDone', l)
      return () => ipcRenderer.removeListener('fs:folderSizesDone', l)
    },
    createFolder: (parent: string, name: string) => ipcRenderer.invoke('fs:createFolder', parent, name),
    rename: (p: string, newName: string) => ipcRenderer.invoke('fs:rename', p, newName),
    delete: (p: string, permanent?: boolean) => ipcRenderer.invoke('fs:delete', p, permanent),
    copy: (src: string, destDir: string) => ipcRenderer.invoke('fs:copy', src, destDir),
    move: (src: string, destDir: string) => ipcRenderer.invoke('fs:move', src, destDir),
  },
  app: {
    getInfo: (): Promise<{ platform: string; version: string }> => ipcRenderer.invoke('app:getInfo'),
  },
}

contextBridge.exposeInMainWorld('workbench', api)
export type WorkbenchAPI = typeof api