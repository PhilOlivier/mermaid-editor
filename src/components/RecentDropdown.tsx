import { useState, useRef, useEffect } from 'react'
import type { RecentHandle } from '../lib/types'

interface RecentDropdownProps {
  handles: RecentHandle[]
  onOpen: (h: FileSystemFileHandle) => void
  onBrowse: () => void
}

const ICON_OPEN = (
  <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
    <path d="M5 3h9l5 5v13H5V3z"/><polyline points="14,3 14,8 19,8"/>
  </svg>
)

export default function RecentDropdown({ handles, onOpen, onBrowse }: RecentDropdownProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        title="Open file"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-transparent text-text-dim font-sans text-[12px] font-medium cursor-pointer transition-all whitespace-nowrap hover:border-accent hover:text-text hover:bg-accent-dim"
      >
        {ICON_OPEN} Open
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1.5 min-w-[220px] bg-surface border border-border rounded-md shadow-lg z-50 py-1 overflow-hidden">
          {handles.length > 0 && handles.map(f => (
            <button
              key={f.name + '-' + f.openedAt}
              onClick={() => { onOpen(f.handle); setOpen(false) }}
              className="w-full text-left px-3 py-2 font-mono text-[12px] text-text-dim hover:bg-accent-dim hover:text-text transition-colors truncate block"
              title={f.name}
            >
              {f.name}
            </button>
          ))}
          {handles.length > 0 && <div className="my-1 border-t border-border" />}
          <button
            onClick={() => { onBrowse(); setOpen(false) }}
            className="w-full text-left px-3 py-2 font-mono text-[12px] text-text-dim hover:bg-accent-dim hover:text-text transition-colors block"
          >
            Browse for file…
          </button>
        </div>
      )}
    </div>
  )
}
