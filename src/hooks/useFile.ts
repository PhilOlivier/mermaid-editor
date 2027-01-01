import { useState, useRef, useCallback, useEffect } from 'react'
import { get, set } from 'idb-keyval'
import type { RecentHandle } from '../lib/types'

// Safari and Firefox don't let a page open and save files on the computer.
export const canUseFiles = 'showOpenFilePicker' in window && 'showSaveFilePicker' in window

// Text that isn't in a file yet, kept in this browser so a refresh doesn't lose it.
const DRAFT_KEY = 'draft'

function loadDraft(): string {
  try { return localStorage.getItem(DRAFT_KEY) ?? '' } catch { return '' }
}

function storeDraft(text: string) {
  try {
    if (text) localStorage.setItem(DRAFT_KEY, text)
    else localStorage.removeItem(DRAFT_KEY)
  } catch { /* storage is full or blocked */ }
}

// Only clears the text that was just saved, so another tab's draft survives.
function clearDraft(savedText: string) {
  if (loadDraft() === savedText) storeDraft('')
}

function okToDiscard(text: string): boolean {
  return !text.trim() || window.confirm("This diagram isn't saved to a file. Discard it?")
}

export type SaveStatus = 'saved' | 'saving' | 'error'

const RECENT_KEY = 'recent-handles'
const MAX_RECENT = 10

async function loadRecentHandles(): Promise<RecentHandle[]> {
  return (await get<RecentHandle[]>(RECENT_KEY)) ?? []
}

async function pushRecentHandle(h: FileSystemFileHandle): Promise<RecentHandle[]> {
  const existing = await loadRecentHandles()
  const deduped: RecentHandle[] = []
  for (const entry of existing) {
    const same = await entry.handle.isSameEntry(h).catch(() => false)
    if (!same) deduped.push(entry)
  }
  const next = [{ handle: h, name: h.name, openedAt: Date.now() }, ...deduped].slice(0, MAX_RECENT)
  await set(RECENT_KEY, next)
  return next
}

export function useFile(
  onContentChange: (content: string) => void,
  onImmediateRender?: (content: string) => void,
) {
  const [filename,      setFilename]      = useState('')
  const [handle,        setHandle]        = useState<FileSystemFileHandle | null>(null)
  const [content,       setContentState]  = useState(loadDraft)
  const [saveStatus,    setSaveStatus]    = useState<SaveStatus>('saved')
  const [saveError,     setSaveError]     = useState('')
  const [recentHandles, setRecentHandles] = useState<RecentHandle[]>([])

  const handleRef            = useRef<FileSystemFileHandle | null>(null)
  const contentRef           = useRef(content)
  const lastWriteMtime       = useRef(0)
  const autoSaveTimer        = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onContentChangeRef   = useRef(onContentChange)
  const onImmediateRenderRef = useRef(onImmediateRender)

  useEffect(() => { onContentChangeRef.current = onContentChange })
  useEffect(() => { onImmediateRenderRef.current = onImmediateRender })

  // Load recent handles from IndexedDB on mount
  useEffect(() => {
    void loadRecentHandles().then(setRecentHandles)
  }, [])

  const reportError = useCallback((err: unknown, writing = false) => {
    const { name, message } = err as DOMException
    // From a picker this means the person closed it. From a write it's a failure.
    if (name === 'AbortError' && !writing) return
    console.error(err)
    setSaveError(`${name}: ${message}`)
    setSaveStatus('error')
  }, [])

  // The recent list is a convenience, so a failure here must never stop a save.
  const addToRecent = useCallback(async (h: FileSystemFileHandle) => {
    try {
      setRecentHandles(await pushRecentHandle(h))
    } catch (err) {
      console.warn('Could not update recent files', err)
    }
  }, [])

  const doSave = useCallback(async (h: FileSystemFileHandle, text: string) => {
    setSaveStatus('saving')
    try {
      lastWriteMtime.current = Date.now()
      const writable = await h.createWritable()
      await writable.write(text)
      await writable.close()
      // Re-seed from actual on-disk mtime (critical for HFS+ 1s resolution)
      lastWriteMtime.current = (await h.getFile()).lastModified
      clearDraft(text)
      setSaveStatus('saved')
    } catch (err) {
      reportError(err, true)
    }
  }, [reportError])

  // Writes an edit that is still waiting for auto-save. Call it before switching
  // files, or the old file's text would be written to the new one.
  const flushPendingSave = useCallback(async () => {
    if (!autoSaveTimer.current) return
    clearTimeout(autoSaveTimer.current)
    autoSaveTimer.current = null
    if (handleRef.current) await doSave(handleRef.current, contentRef.current)
  }, [doSave])

  const openFile = useCallback(async (h: FileSystemFileHandle) => {
    try {
      if (await h.requestPermission({ mode: 'readwrite' }) !== 'granted') return
      if (!handleRef.current && !okToDiscard(contentRef.current)) return
      await flushPendingSave()
      const file = await h.getFile()
      const text = await file.text()
      lastWriteMtime.current = file.lastModified
      handleRef.current = h
      setHandle(h)
      setFilename(h.name)
      setContentState(text)
      contentRef.current = text
      storeDraft('')
      setSaveStatus('saved')
      if (onImmediateRenderRef.current) onImmediateRenderRef.current(text)
      else onContentChangeRef.current(text)
      await addToRecent(h)
    } catch (err) {
      reportError(err)
    }
  }, [flushPendingSave, addToRecent, reportError])

  const browseAndOpen = useCallback(async () => {
    try {
      const [h] = await window.showOpenFilePicker({
        multiple: false,
        types: [{ description: 'Mermaid diagram', accept: { 'text/plain': ['.mmd', '.md', '.txt'] } }],
      })
      await openFile(h)
    } catch (err) {
      reportError(err)
    }
  }, [openFile, reportError])

  const newFile = useCallback(async () => {
    if (!handleRef.current && !okToDiscard(contentRef.current)) return
    try {
      const h = await window.showSaveFilePicker({
        suggestedName: 'diagram.mmd',
        types: [{ description: 'Mermaid diagram', accept: { 'text/plain': ['.mmd'] } }],
      })
      await flushPendingSave()
      handleRef.current = h
      setHandle(h)
      setFilename(h.name)
      await doSave(h, '')
      setContentState('')
      contentRef.current = ''
      storeDraft('')
      if (onImmediateRenderRef.current) onImmediateRenderRef.current('')
      else onContentChangeRef.current('')
      await addToRecent(h)
    } catch (err) {
      reportError(err)
    }
  }, [doSave, flushPendingSave, addToRecent, reportError])

  const saveFile = useCallback(async () => {
    if (!canUseFiles) return
    if (autoSaveTimer.current) { clearTimeout(autoSaveTimer.current); autoSaveTimer.current = null }
    let h = handleRef.current
    if (!h) {
      try {
        h = await window.showSaveFilePicker({
          suggestedName: 'diagram.mmd',
          types: [{ description: 'Mermaid diagram', accept: { 'text/plain': ['.mmd'] } }],
        })
        handleRef.current = h
        setHandle(h)
        setFilename(h.name)
        await addToRecent(h)
      } catch (err) {
        reportError(err)
        return
      }
    }
    await doSave(h, contentRef.current)
  }, [doSave, addToRecent, reportError])

  const updateContent = useCallback((next: string) => {
    setContentState(next)
    contentRef.current = next
    onContentChangeRef.current(next)
    storeDraft(next)
    if (handleRef.current) {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current)
      autoSaveTimer.current = setTimeout(() => {
        const h = handleRef.current
        if (h) void doSave(h, next)
        autoSaveTimer.current = null
      }, 500)
    }
  }, [doSave])

  // Poll for external edits every 1s when a file is open
  useEffect(() => {
    if (!handle) return
    const id = setInterval(async () => {
      const h = handleRef.current
      if (!h) return
      try {
        const file = await h.getFile()
        if (file.lastModified > lastWriteMtime.current + 200) {
          lastWriteMtime.current = file.lastModified
          const text = await file.text()
          setContentState(text)
          contentRef.current = text
          if (onImmediateRenderRef.current) onImmediateRenderRef.current(text)
          else onContentChangeRef.current(text)
        }
      } catch { clearInterval(id) }
    }, 1000)
    return () => clearInterval(id)
  }, [handle])

  // Save a waiting edit when the tab goes hidden. With nothing waiting, leave the
  // file alone: another program may have changed it since.
  useEffect(() => {
    const onVisibility = () => { if (document.visibilityState === 'hidden') void flushPendingSave() }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [flushPendingSave])

  return {
    filename,
    content,
    saveStatus,
    saveError,
    recentHandles,
    setContent: updateContent,
    openFile,
    browseAndOpen,
    saveFile,
    newFile,
  }
}
