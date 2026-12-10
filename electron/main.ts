import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  shell,
} from 'electron'
import fs from 'node:fs/promises'
import path from 'node:path'

let mainWindow: BrowserWindow | null = null

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg', 'ico', 'tiff', 'tif'])
const TEXT_EXTS = new Set(['txt', 'md', 'json', 'xml', 'yaml', 'yml', 'csv', 'log', 'ini', 'cfg', 'js', 'ts', 'tsx', 'jsx', 'py', 'java', 'c', 'cpp', 'cs', 'go', 'rs', 'html', 'css', 'sh', 'bat', 'ps1', 'sql'])

function extOf(name: string): string {
  const i = name.lastIndexOf('.')
  return i >= 0 ? name.slice(i + 1).toLowerCase() : ''
}

function categoryOf(name: string, isDir: boolean): string {
  if (isDir) return 'Folders'
  const ext = extOf(name)
  if (IMAGE_EXTS.has(ext)) return 'Images'
  if (['mp4', 'mkv', 'avi', 'mov', 'wmv', 'webm', 'flv'].includes(ext)) return 'Videos'
  if (['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'wma'].includes(ext)) return 'Audio'
  if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz'].includes(ext)) return 'Archives'
  if (['exe', 'msi', 'bat', 'cmd', 'com', 'scr'].includes(ext)) return 'Executables'
  if (['js', 'ts', 'tsx', 'jsx', 'py', 'java', 'c', 'cpp', 'cs', 'go', 'rs', 'html', 'css', 'json', 'xml', 'yaml', 'yml', 'sh', 'sql', 'rb', 'php', 'kt', 'swift'].includes(ext)) return 'Code'
  if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'md', 'csv', 'rtf', 'odt', 'ods', 'odp'].includes(ext)) return 'Documents'
  return 'Other'
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    frame: false,
    backgroundColor: '#0F1115',
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })

  mainWindow.on('maximize', () => mainWindow?.webContents.send('window:maximized', true))
  mainWindow.on('unmaximize', () => mainWindow?.webContents.send('window:maximized', false))
  mainWindow.on('closed', () => { mainWindow = null })
  mainWindow.webContents.on('console-message', (_e, level, message) => {
    console.log('[Renderer]', level, message)
  })

  const isDev = process.argv.includes('--dev')
  if (isDev) {
    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173'
    await mainWindow.loadURL(devUrl)
  } else {
    const { createServer } = await import('node:http')
    const distDir = path.join(__dirname, '../dist')
    const server = createServer(async (req, res) => {
      try {
        const reqPath = (req.url || '/').split('?')[0]
        const safeRel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '')
        let filePath = path.join(distDir, safeRel)
        try {
          const st = await fs.stat(filePath)
          if (st.isDirectory()) filePath = path.join(filePath, 'index.html')
        } catch {
          filePath = path.join(distDir, 'index.html')
        }
        const ext = path.extname(filePath).toLowerCase()
        const mime: Record<string, string> = {
          '.html': 'text/html; charset=utf-8',
          '.js': 'application/javascript; charset=utf-8',
          '.css': 'text/css; charset=utf-8',
          '.json': 'application/json; charset=utf-8',
          '.svg': 'image/svg+xml',
          '.png': 'image/png',
          '.ico': 'image/x-icon',
          '.woff': 'font/woff',
          '.woff2': 'font/woff2',
        }
        const content = await fs.readFile(filePath)
        res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' })
        res.end(content)
      } catch (err) {
        res.writeHead(500)
        res.end(String(err))
      }
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()))
    const addr = server.address() as { port: number }
    await mainWindow.loadURL(`http://127.0.0.1:${addr.port}`)
  }
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Window controls
ipcMain.handle('window:minimize', () => mainWindow?.minimize())
ipcMain.handle('window:maximize', () => {
  if (!mainWindow) return false
  if (mainWindow.isMaximized()) { mainWindow.unmaximize(); return false }
  mainWindow.maximize(); return true
})
ipcMain.handle('window:close', () => mainWindow?.close())
ipcMain.handle('window:quit', () => app.quit())
ipcMain.handle('window:isMaximized', () => mainWindow?.isMaximized() ?? false)

// Dialog
ipcMain.handle('dialog:pickFolder', async () => {
  if (!mainWindow) return null
  const r = await dialog.showOpenDialog(mainWindow, { properties: ['openDirectory'], title: 'Select Folder' })
  if (r.canceled || r.filePaths.length === 0) return null
  return r.filePaths[0]
})
ipcMain.handle('dialog:pickFile', async () => {
  if (!mainWindow) return null
  const r = await dialog.showOpenDialog(mainWindow, { properties: ['openFile'], title: 'Select File' })
  if (r.canceled || r.filePaths.length === 0) return null
  return r.filePaths[0]
})

// Shell
ipcMain.handle('shell:openPath', async (_e, targetPath: string) => {
  const errMsg = await shell.openPath(targetPath)
  return { ok: !errMsg, error: errMsg || undefined }
})
ipcMain.handle('shell:revealInExplorer', async (_e, targetPath: string) => {
  shell.showItemInFolder(targetPath)
  return { ok: true }
})
ipcMain.handle('shell:openExternal', async (_e, url: string) => {
  await shell.openExternal(url)
  return { ok: true }
})

// Filesystem
ipcMain.handle('fs:drives', async () => {
  const drives: string[] = []
  for (let c = 65; c <= 90; c++) {
    const letter = String.fromCharCode(c)
    const root = `${letter}:\\`
    try { await fs.access(root); drives.push(root) } catch { /* not available */ }
  }
  return drives
})
ipcMain.handle('fs:home', () => {
  return process.env.USERPROFILE || process.env.HOME || 'C:\\'
})
ipcMain.handle('fs:listDir', async (_e, dirPath: string, opts?: { includeHidden?: boolean }) => {
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true })
    const includeHidden = !!opts?.includeHidden
    const items = await Promise.all(
      entries
        .filter((e) => includeHidden || !e.name.startsWith('.'))
        .map(async (e) => {
          const full = path.join(dirPath, e.name)
          let st
          try { st = await fs.stat(full) } catch { return null }
          return {
            name: e.name,
            path: full,
            isDir: e.isDirectory(),
            size: st.size,
            modifiedAt: st.mtime.toISOString(),
            createdAt: st.birthtime.toISOString(),
            ext: e.isDirectory() ? '' : extOf(e.name),
            category: categoryOf(e.name, e.isDirectory()),
            isHidden: e.name.startsWith('.'),
            isSymlink: e.isSymbolicLink(),
          }
        }),
    )
    return { ok: true, items: items.filter(Boolean) as any[] }
  } catch (err) {
    return { ok: false, items: [], error: String(err) }
  }
})
ipcMain.handle('fs:stat', async (_e, targetPath: string) => {
  try {
    const st = await fs.stat(targetPath)
    return { ok: true, size: st.size, modifiedAt: st.mtime.toISOString(), createdAt: st.birthtime.toISOString(), isDir: st.isDirectory() }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
})
ipcMain.handle('fs:folderSize', async (_e, dirPath: string) => {
  let total = 0
  const stack = [dirPath]
  while (stack.length) {
    const cur = stack.pop()!
    let entries
    try { entries = await fs.readdir(cur, { withFileTypes: true }) } catch { continue }
    for (const e of entries) {
      const full = path.join(cur, e.name)
      try {
        const st = await fs.stat(full)
        if (st.isDirectory()) stack.push(full)
        else total += st.size
      } catch { /* skip */ }
    }
  }
  return { ok: true, size: total }
})
ipcMain.handle('fs:readPreview', async (_e, targetPath: string, maxBytes = 262144) => {
  try {
    const st = await fs.stat(targetPath)
    if (st.size > 50 * 1024 * 1024) return { ok: false, error: 'File too large for preview' }
    const ext = extOf(path.basename(targetPath))
    if (IMAGE_EXTS.has(ext)) {
      const buf = await fs.readFile(targetPath)
      const mime = ext === 'svg' ? 'image/svg+xml' : `image/${ext === 'jpg' ? 'jpeg' : ext}`
      return { ok: true, kind: 'image', dataUrl: `data:${mime};base64,${buf.toString('base64')}` }
    }
    if (TEXT_EXTS.has(ext) || st.size < 1024 * 1024) {
      const buf = await fs.readFile(targetPath)
      const slice = buf.subarray(0, maxBytes)
      // crude binary check
      let binary = false
      for (let i = 0; i < slice.length; i++) if (slice[i] === 0) { binary = true; break }
      if (binary) return { ok: false, error: 'Binary file' }
      return { ok: true, kind: 'text', text: slice.toString('utf-8'), truncated: st.size > maxBytes }
    }
    return { ok: false, error: 'Unsupported preview type' }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
})
ipcMain.handle('fs:search', async (_e, root: string, query: string, opts?: { maxResults?: number; includeHidden?: boolean; extensions?: string[] }) => {
  const maxResults = opts?.maxResults ?? 2000
  const includeHidden = !!opts?.includeHidden
  const extFilter = opts?.extensions?.map((e) => e.toLowerCase().replace(/^\./, ''))
  const results: any[] = []
  const q = query.toLowerCase()
  const stack = [root]
  let scanned = 0
  const MAX_SCANNED = 200000
  while (stack.length && results.length < maxResults && scanned < MAX_SCANNED) {
    const cur = stack.pop()!
    let entries
    try { entries = await fs.readdir(cur, { withFileTypes: true }) } catch { continue }
    for (const e of entries) {
      if (!includeHidden && e.name.startsWith('.')) continue
      scanned++
      const full = path.join(cur, e.name)
      if (e.name.toLowerCase().includes(q)) {
        try {
          const st = await fs.stat(full)
          const ext = e.isDirectory() ? '' : extOf(e.name)
          if (extFilter && !e.isDirectory() && !extFilter.includes(ext)) continue
          results.push({
            name: e.name, path: full, isDir: e.isDirectory(),
            size: st.size, modifiedAt: st.mtime.toISOString(),
            ext, category: categoryOf(e.name, e.isDirectory()),
          })
          if (results.length >= maxResults) break
        } catch { /* skip */ }
      }
      if (e.isDirectory()) stack.push(full)
    }
  }
  return { ok: true, items: results, scanned }
})
ipcMain.handle('fs:createFolder', async (_e, parentPath: string, name: string) => {
  try {
    const target = path.join(parentPath, name)
    await fs.mkdir(target, { recursive: false })
    return { ok: true, path: target }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
})
ipcMain.handle('fs:rename', async (_e, targetPath: string, newName: string) => {
  try {
    const dir = path.dirname(targetPath)
    const newPath = path.join(dir, newName)
    await fs.rename(targetPath, newPath)
    return { ok: true, path: newPath }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
})
ipcMain.handle('fs:delete', async (_e, targetPath: string, permanent = false) => {
  try {
    if (!permanent) {
      await shell.trashItem(targetPath)
      return { ok: true }
    }
    const st = await fs.stat(targetPath)
    if (st.isDirectory()) await fs.rm(targetPath, { recursive: true, force: true })
    else await fs.unlink(targetPath)
    return { ok: true }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
})
ipcMain.handle('fs:copy', async (_e, src: string, destDir: string) => {
  try {
    const name = path.basename(src)
    const dest = path.join(destDir, name)
    const st = await fs.stat(src)
    if (st.isDirectory()) await fs.cp(src, dest, { recursive: true })
    else await fs.copyFile(src, dest)
    return { ok: true, path: dest }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
})
ipcMain.handle('fs:move', async (_e, src: string, destDir: string) => {
  try {
    const name = path.basename(src)
    const dest = path.join(destDir, name)
    try {
      await fs.rename(src, dest)
      return { ok: true, path: dest }
    } catch {
      const st = await fs.stat(src)
      if (st.isDirectory()) await fs.cp(src, dest, { recursive: true })
      else await fs.copyFile(src, dest)
      const st2 = await fs.stat(src)
      if (st2.isDirectory()) await fs.rm(src, { recursive: true, force: true })
      else await fs.unlink(src)
      return { ok: true, path: dest }
    }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
})
ipcMain.handle('fs:folderSizes', async (_e, dirPath: string) => {
  const sizes: Record<string, number> = {}
  let entries
  try { entries = await fs.readdir(dirPath, { withFileTypes: true }) } catch (err) {
    return { ok: false, sizes: {}, error: String(err) }
  }
  const folders = entries.filter((e) => e.isDirectory()).map((e) => path.join(dirPath, e.name))
  await Promise.all(
    folders.map(async (f) => {
      let total = 0
      const stack = [f]
      while (stack.length) {
        const cur = stack.pop()!
        let ents
        try { ents = await fs.readdir(cur, { withFileTypes: true }) } catch { continue }
        for (const e of ents) {
          const full = path.join(cur, e.name)
          try {
            const st = await fs.stat(full)
            if (st.isDirectory()) stack.push(full)
            else total += st.size
          } catch { /* skip */ }
        }
      }
      sizes[f] = total
    }),
  )
  return { ok: true, sizes }
})

ipcMain.handle('fs:calculateFolderSizes', async (event, dirPath: string) => {
  let entries
  try { entries = await fs.readdir(dirPath, { withFileTypes: true }) } catch (err) {
    event.sender.send('fs:folderSizesDone', { dirPath, error: String(err) })
    return { ok: false, error: String(err) }
  }
  const folders = entries.filter((e) => e.isDirectory()).map((e) => path.join(dirPath, e.name))
  // compute in background, send progressive updates
  ;(async () => {
    for (const f of folders) {
      let total = 0
      const stack = [f]
      let scanned = 0
      while (stack.length && scanned < 500000) {
        const cur = stack.pop()!
        let ents
        try { ents = await fs.readdir(cur, { withFileTypes: true }) } catch { continue }
        for (const e of ents) {
          const full = path.join(cur, e.name)
          try {
            const st = await fs.stat(full)
            if (st.isDirectory()) stack.push(full)
            else { total += st.size; scanned++ }
          } catch { /* skip */ }
        }
      }
      event.sender.send('fs:folderSize', { dirPath, folderPath: f, size: total, approximate: scanned >= 500000 })
    }
    event.sender.send('fs:folderSizesDone', { dirPath })
  })()
  return { ok: true }
})

ipcMain.handle('fs:scan', async (_e, dirPath: string) => {
  const categories: Record<string, { count: number; size: number }> = {}
  let totalFiles = 0
  let totalDirs = 0
  let totalSize = 0
  let scanned = 0
  const MAX = 300000
  const stack = [dirPath]
  while (stack.length && scanned < MAX) {
    const cur = stack.pop()!
    let entries
    try { entries = await fs.readdir(cur, { withFileTypes: true }) } catch { continue }
    for (const e of entries) {
      if (e.name.startsWith('.')) continue
      const full = path.join(cur, e.name)
      let st
      try { st = await fs.stat(full) } catch { continue }
      if (st.isDirectory()) {
        totalDirs++
        stack.push(full)
      } else {
        scanned++
        const cat = categoryOf(e.name, false)
        if (!categories[cat]) categories[cat] = { count: 0, size: 0 }
        categories[cat].count++
        categories[cat].size += st.size
        totalFiles++
        totalSize += st.size
      }
    }
  }
  return { ok: true, categories, totalFiles, totalDirs, totalSize, scanned }
})

ipcMain.handle('app:getInfo', () => ({
  platform: process.platform,
  version: app.getVersion(),
}))