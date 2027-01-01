import { useEffect, useRef, useCallback, forwardRef, useImperativeHandle, useState } from 'react'

interface PreviewPaneProps {
  svgHtml: string
  onZoomChange: (pct: number) => void
  onToggleCollapse: () => void
}

export interface PreviewPaneHandle {
  fitToView: () => void
  getSvg: () => SVGSVGElement | null
}

const EDGE_TOGGLE_ICON = (
  <svg width="8" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 8 12">
    <polyline points="6,1 2,6 6,11"/>
  </svg>
)

const PreviewPane = forwardRef<PreviewPaneHandle, PreviewPaneProps>(function PreviewPane(
  { svgHtml, onZoomChange, onToggleCollapse },
  ref,
) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const innerRef  = useRef<HTMLDivElement>(null)
  const outputRef = useRef<HTMLDivElement>(null)

  const panX    = useRef(40)
  const panY    = useRef(40)
  const scale   = useRef(1)
  const isPanning  = useRef(false)
  const spaceHeld  = useRef(false)
  const dragStart  = useRef({ x: 0, y: 0 })
  const panStart   = useRef({ x: 0, y: 0 })
  const [spaceActive, setSpaceActive] = useState(false)

  const applyTransform = useCallback(() => {
    if (!innerRef.current) return
    innerRef.current.style.transform =
      `translate(${panX.current}px, ${panY.current}px) scale(${scale.current})`
    onZoomChange(Math.round(scale.current * 100))
  }, [onZoomChange])

  // Fit diagram to fill the preview canvas
  const fitToView = useCallback(() => {
    const canvas = canvasRef.current
    const output = outputRef.current
    if (!canvas || !output) return
    const svg = output.querySelector('svg')
    if (!svg) return
    const svgW = parseFloat(svg.getAttribute('width') || '0') || svg.getBoundingClientRect().width
    const svgH = parseFloat(svg.getAttribute('height') || '0') || svg.getBoundingClientRect().height
    if (!svgW || !svgH) return
    const canvasW = canvas.clientWidth
    const canvasH = canvas.clientHeight
    const padding = 80
    const newScale = Math.min((canvasW - padding) / svgW, (canvasH - padding) / svgH)
    scale.current = Math.max(0.1, Math.min(4, newScale))
    panX.current  = (canvasW - svgW * scale.current) / 2
    panY.current  = (canvasH - svgH * scale.current) / 2
    applyTransform()
  }, [applyTransform])

  const getSvg = useCallback(() => outputRef.current?.querySelector('svg') ?? null, [])

  useImperativeHandle(ref, () => ({ fitToView, getSvg }), [fitToView, getSvg])

  // Keyboard: spacebar detection
  useEffect(() => {
    const isInEditor = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      return t.closest('.cm-editor') !== null || t.tagName === 'TEXTAREA' || t.tagName === 'INPUT'
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isInEditor(e)) {
        if (!spaceHeld.current) {
          spaceHeld.current = true
          setSpaceActive(true)
          e.preventDefault()
        }
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spaceHeld.current = false
        setSpaceActive(false)
        if (isPanning.current) {
          isPanning.current = false
          canvasRef.current?.classList.remove('!cursor-grabbing')
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  // Mouse pan
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const onMouseDown = (e: MouseEvent) => {
      if (!spaceHeld.current || e.button !== 0) return
      isPanning.current = true
      dragStart.current = { x: e.clientX, y: e.clientY }
      panStart.current  = { x: panX.current, y: panY.current }
      canvas.style.cursor = 'grabbing'
      e.preventDefault()
    }
    const onMouseMove = (e: MouseEvent) => {
      if (!isPanning.current) return
      panX.current = panStart.current.x + (e.clientX - dragStart.current.x)
      panY.current = panStart.current.y + (e.clientY - dragStart.current.y)
      applyTransform()
    }
    const onMouseUp = (e: MouseEvent) => {
      if (isPanning.current && e.button === 0) {
        isPanning.current = false
        canvas.style.cursor = spaceHeld.current ? 'grab' : ''
      }
    }

    canvas.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    return () => {
      canvas.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [applyTransform])

  // Scroll-wheel zoom centred on cursor
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect   = canvas.getBoundingClientRect()
      const mouseX = e.clientX - rect.left
      const mouseY = e.clientY - rect.top
      const delta  = e.deltaY < 0 ? 0.1 : -0.1
      const newScale = Math.min(4, Math.max(0.1, scale.current + delta))
      panX.current = mouseX - (mouseX - panX.current) * (newScale / scale.current)
      panY.current = mouseY - (mouseY - panY.current) * (newScale / scale.current)
      scale.current = newScale
      applyTransform()
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [applyTransform])

  const adjustZoom = (delta: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const cx = canvas.clientWidth  / 2
    const cy = canvas.clientHeight / 2
    const newScale = Math.min(4, Math.max(0.1, scale.current + delta))
    panX.current = cx - (cx - panX.current) * (newScale / scale.current)
    panY.current = cy - (cy - panY.current) * (newScale / scale.current)
    scale.current = newScale
    applyTransform()
  }

  const resetView = () => {
    scale.current = 1
    panX.current  = 40
    panY.current  = 40
    applyTransform()
  }

  // Apply initial transform on mount
  useEffect(() => { applyTransform() }, [applyTransform])

  return (
    <div className="flex flex-col h-full overflow-hidden bg-bg relative">
      {/* Edge toggle — always visible even when editor is collapsed */}
      <button
        onClick={onToggleCollapse}
        title="Toggle editor (C)"
        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-3.5 h-12 bg-surface2 border border-l-0 border-border rounded-r-md cursor-pointer flex items-center justify-center text-text-dim transition-all hover:bg-accent-dim hover:border-accent hover:text-text"
      >
        {EDGE_TOGGLE_ICON}
      </button>

      {/* Pane header */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-surface2 border-b border-border text-[11px] font-mono text-text-dim tracking-[0.06em] uppercase flex-shrink-0 select-none">
        <span>preview</span>
        <div className="flex items-center gap-0.5">
          <ZoomBtn onClick={() => adjustZoom(-0.1)} title="Zoom out">−</ZoomBtn>
          <ZoomBtn onClick={() => adjustZoom(+0.1)} title="Zoom in">+</ZoomBtn>
          <ZoomBtn onClick={resetView} title="Reset view (home)" style={{ marginLeft: 2, fontSize: 10 }}>⌂</ZoomBtn>
          <ZoomBtn onClick={fitToView} title="Fit to view (F)" style={{ marginLeft: 2, fontSize: 9 }}>⊡</ZoomBtn>
        </div>
      </div>

      {/* Pan canvas */}
      <div
        ref={canvasRef}
        className={`flex-1 overflow-hidden relative ${spaceActive ? 'cursor-grab' : 'cursor-default'}`}
      >
        <div ref={innerRef} className="absolute top-0 left-0 will-change-transform" style={{ transformOrigin: '0 0' }}>
          <div ref={outputRef} className="p-10 min-w-[200px] min-h-[200px]">
            {svgHtml && (
              <div dangerouslySetInnerHTML={{ __html: svgHtml }} />
            )}
          </div>
        </div>

        {spaceActive && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 font-mono text-[10px] text-text-dim bg-surface2 border border-border px-2.5 py-1 rounded-full pointer-events-none whitespace-nowrap">
            drag to pan
          </div>
        )}
      </div>
    </div>
  )
})

export default PreviewPane

function ZoomBtn({ onClick, title, children, style }: {
  onClick: () => void
  title?: string
  children: React.ReactNode
  style?: React.CSSProperties
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={style}
      className="w-6.5 h-6.5 w-[26px] h-[26px] rounded-[5px] border border-border bg-transparent text-text-dim cursor-pointer text-sm flex items-center justify-center transition-all font-mono hover:border-accent hover:text-text hover:bg-accent-dim"
    >
      {children}
    </button>
  )
}
