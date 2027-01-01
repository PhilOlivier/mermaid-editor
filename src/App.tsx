import { useState, useRef, useEffect, useCallback } from 'react'
import Header from './components/Header'
import EditorPane from './components/EditorPane'
import PreviewPane, { type PreviewPaneHandle } from './components/PreviewPane'
import StatusBar from './components/StatusBar'
import Notice from './components/Notice'
import EmptyState from './components/EmptyState'
import { useMermaid } from './hooks/useMermaid'
import { useFile, canUseFiles } from './hooks/useFile'
import type { DiagramTheme } from './lib/types'

const STORAGE_KEY = 'split-pos'
const MIN_SPLIT   = 200
const DEFAULT_POS = () => Math.round(window.innerWidth / 2)

function getSavedSplit(): number {
  const v = localStorage.getItem(STORAGE_KEY)
  return v ? parseInt(v, 10) : DEFAULT_POS()
}

export default function App() {
  const [theme, setThemeState] = useState<DiagramTheme>('dark')
  const [collapsed, setCollapsed] = useState(false)
  const [splitPos, setSplitPos] = useState(getSavedSplit)
  const [zoom, setZoom] = useState(100)

  const isDragging   = useRef(false)
  const dragStartX   = useRef(0)
  const dragStartPos = useRef(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const previewRef   = useRef<PreviewPaneHandle>(null)
  const renderTimer  = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { status, error, svgHtml, render, setTheme: applyTheme } = useMermaid()

  const scheduleRender = useCallback((code: string) => {
    if (renderTimer.current) clearTimeout(renderTimer.current)
    renderTimer.current = setTimeout(() => render(code), 400)
  }, [render])

  const handleContentChange = useCallback((code: string) => {
    scheduleRender(code)
  }, [scheduleRender])

  const {
    filename, content, setContent,
    openFile, browseAndOpen, saveFile, newFile,
    recentHandles, saveStatus, saveError,
  } = useFile(handleContentChange, render)

  useEffect(() => { render(content) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleThemeChange = useCallback((t: DiagramTheme) => {
    setThemeState(t)
    applyTheme(t)
    render(content)
  }, [applyTheme, render, content])

  const toggleCollapse = useCallback(() => {
    setCollapsed(c => !c)
  }, [])

  const onDividerMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isDragging.current   = true
    dragStartX.current   = e.clientX
    dragStartPos.current = splitPos
  }, [splitPos])

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return
      const containerW = containerRef.current?.clientWidth ?? window.innerWidth
      const newPos = Math.max(
        MIN_SPLIT,
        Math.min(containerW - MIN_SPLIT, dragStartPos.current + (e.clientX - dragStartX.current)),
      )
      setSplitPos(newPos)
    }
    const onMouseUp = () => {
      if (!isDragging.current) return
      isDragging.current = false
      setSplitPos(pos => {
        localStorage.setItem(STORAGE_KEY, String(pos))
        return pos
      })
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [])

  useEffect(() => {
    const isInEditor = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      return t.closest('.cm-editor') !== null || t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.tagName === 'SELECT'
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault()
        void saveFile()
        return
      }
      if (isInEditor(e)) return
      if (e.key === 'c' || e.key === 'C') {
        if (!e.ctrlKey && !e.metaKey) toggleCollapse()
      }
      if (e.key === 'f' || e.key === 'F') {
        if (!e.ctrlKey && !e.metaKey) previewRef.current?.fitToView()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleCollapse, saveFile])

  const getSvgEl = (): SVGSVGElement | null =>
    previewRef.current?.getSvg() ?? null

  const exportSVG = useCallback(() => {
    const svg = getSvgEl()
    if (!svg) return
    const blob = new Blob([svgToText(svg)], { type: 'image/svg+xml' })
    triggerDownload(blob, (filename || 'diagram').replace(/\.\w+$/, '') + '.svg')
  }, [filename])

  const exportPNG = useCallback(async () => {
    const svg = getSvgEl()
    if (!svg) return
    const w = parseFloat(svg.getAttribute('width') || '800')
    const h = parseFloat(svg.getAttribute('height') || '600')
    const scale = 2
    const canvas = document.createElement('canvas')
    canvas.width  = w * scale
    canvas.height = h * scale
    const ctx = canvas.getContext('2d')!
    const img = new Image()
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgToText(svg))
    await new Promise<void>((resolve, reject) => {
      img.onload  = () => { ctx.drawImage(img, 0, 0, w * scale, h * scale); resolve() }
      img.onerror = reject
      img.src     = url
    })
    canvas.toBlob(blob => {
      if (blob) triggerDownload(blob, (filename || 'diagram').replace(/\.\w+$/, '') + '.png')
    }, 'image/png')
  }, [filename])

  const copySVG = useCallback(async () => {
    const svg = getSvgEl()
    if (!svg) return
    try {
      await navigator.clipboard.writeText(svgToText(svg))
    } catch { /* ignore if clipboard not available */ }
  }, [])

  return (
    <div className="grid h-screen overflow-hidden bg-bg text-text font-sans text-sm" style={{ gridTemplateRows: '48px auto 1fr 28px' }}>
      <Header
        filename={filename}
        saveStatus={saveStatus}
        theme={theme}
        onThemeChange={handleThemeChange}
        recentHandles={recentHandles}
        onOpen={openFile}
        onBrowse={browseAndOpen}
        onSave={saveFile}
        onExportSVG={exportSVG}
        onExportPNG={exportPNG}
        onCopy={copySVG}
        onNew={newFile}
      />

      <Notice />

      <div ref={containerRef} className="flex overflow-hidden relative">
        <div
          className="flex flex-col overflow-hidden transition-[width] duration-[250ms] cubic-bezier(0.4,0,0.2,1)"
          style={{ width: collapsed ? 0 : splitPos, minWidth: 0, flexShrink: 0 }}
        >
          <EditorPane
            content={content}
            onChange={setContent}
            status={status}
            error={error}
            collapsed={collapsed}
            onToggleCollapse={toggleCollapse}
          />
        </div>

        {!collapsed && (
          <div
            onMouseDown={onDividerMouseDown}
            className="w-px bg-border hover:bg-accent flex-shrink-0 cursor-col-resize transition-colors relative z-10"
            style={{ cursor: 'col-resize' }}
          />
        )}

        <div className="flex-1 overflow-hidden min-w-0 h-full relative">
          <PreviewPane
            ref={previewRef}
            svgHtml={svgHtml}
            onZoomChange={setZoom}
            onToggleCollapse={toggleCollapse}
          />
          {!content.trim() && (
            <EmptyState
              recent={recentHandles[0]}
              hasFile={filename !== ''}
              onOpen={openFile}
              onBrowse={canUseFiles ? browseAndOpen : undefined}
            />
          )}
        </div>
      </div>

      <StatusBar status={status} saveStatus={saveStatus} saveError={saveError} content={content} zoom={zoom} />
    </div>
  )
}

// outerHTML writes <br> without closing it, which makes the SVG file invalid.
function svgToText(svg: SVGSVGElement): string {
  return new XMLSerializer().serializeToString(svg)
}

function triggerDownload(blob: Blob, filename: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}
