import { useState, useCallback, useRef } from 'react'
import mermaid, { type MermaidConfig } from 'mermaid'
import type { DiagramTheme, RenderStatus } from '../lib/types'

const CONFIG: MermaidConfig = {
  startOnLoad: false,
  // Stops a diagram from somebody else running code in the page.
  securityLevel: 'strict',
  suppressErrorRendering: true,
  // An installed font, not a web font: Mermaid sizes boxes before a web font has
  // loaded, and exported files can't use one, so labels were cut off.
  fontFamily: 'Arial, Helvetica, sans-serif',
}

mermaid.initialize({ ...CONFIG, theme: 'dark' })

let currentThemeCache: DiagramTheme = 'dark'

function fixSvgSize(svgEl: SVGSVGElement) {
  const vb = svgEl.getAttribute('viewBox')
  if (vb) {
    const parts = vb.split(/[\s,]+/).map(Number)
    const vbW = parts[2], vbH = parts[3]
    if (vbW && vbH) {
      svgEl.setAttribute('width', String(vbW))
      svgEl.setAttribute('height', String(vbH))
    } else {
      svgEl.removeAttribute('width')
      svgEl.removeAttribute('height')
    }
  } else {
    svgEl.removeAttribute('width')
    svgEl.removeAttribute('height')
  }
  svgEl.style.maxWidth = 'none'
}

export function useMermaid() {
  const [status, setStatus] = useState<RenderStatus>('ok')
  const [error, setError] = useState<string>('')
  const [svgHtml, setSvgHtml] = useState<string>('')
  const themeRef = useRef<DiagramTheme>('dark')

  const render = useCallback(async (code: string) => {
    if (!code.trim()) {
      setSvgHtml('')
      setStatus('ok')
      setError('')
      return
    }

    setStatus('pending')

    try {
      const id = 'mermaid-' + Date.now()
      const { svg } = await mermaid.render(id, code)

      // In strict mode Mermaid returns HTML, where <br> isn't closed, so reading it
      // as XML fails on any label with a line break.
      const doc = new DOMParser().parseFromString(svg, 'text/html')
      const svgEl = doc.querySelector('svg')
      if (!svgEl) throw new Error('Mermaid returned no diagram')
      fixSvgSize(svgEl)

      setSvgHtml(svgEl.outerHTML)
      setStatus('ok')
      setError('')
    } catch (err) {
      setStatus('error')
      const msg = (err instanceof Error ? err.message : String(err))
        .replace(/^Error: /, '')
        .split('\n')
        .slice(0, 3)
        .join('\n')
      setError(msg)
    }
  }, [])

  const setTheme = useCallback((theme: DiagramTheme) => {
    if (theme === themeRef.current && theme === currentThemeCache) return
    themeRef.current = theme
    currentThemeCache = theme
    mermaid.initialize({ ...CONFIG, theme })
  }, [])

  return { status, error, svgHtml, render, setTheme }
}
