import RecentDropdown from './RecentDropdown'
import type { DiagramTheme } from '../lib/types'
import type { RecentHandle } from '../lib/types'
import { canUseFiles, type SaveStatus } from '../hooks/useFile'

interface HeaderProps {
  filename: string
  saveStatus: SaveStatus
  theme: DiagramTheme
  onThemeChange: (t: DiagramTheme) => void
  recentHandles: RecentHandle[]
  onOpen: (h: FileSystemFileHandle) => void
  onBrowse: () => void
  onSave: () => void
  onExportSVG: () => void
  onExportPNG: () => void
  onCopy: () => void
  onNew: () => void
}

const ICON_SAVE = (
  <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
    <polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/>
  </svg>
)

const ICON_EXPORT = (
  <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
)

const ICON_COPY = (
  <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
    <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
)

const ICON_NEW = (
  <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14,2 14,8 20,8"/><line x1="12" y1="18" x2="12" y2="12"/>
    <line x1="9" y1="15" x2="15" y2="15"/>
  </svg>
)

const SAVE_STATUS_COLOR: Record<SaveStatus, string> = {
  saved:  'bg-success',
  saving: 'bg-[#ffb347]',
  error:  'bg-error',
}

export default function Header({
  filename, saveStatus, theme, onThemeChange,
  recentHandles, onOpen, onBrowse, onSave,
  onExportSVG, onExportPNG, onCopy, onNew,
}: HeaderProps) {
  const displayName = filename.length > 40 ? '…' + filename.slice(-38) : filename

  return (
    <header className="flex items-center justify-between px-5 border-b border-border bg-surface h-12 gap-4 flex-shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2.5 font-mono text-[13px] tracking-[0.04em] text-text-dim flex-shrink-0">
          <div className="w-2 h-2 rounded-full bg-accent shadow-[0_0_8px_#7c6aff]" />
          mermaid.editor
        </div>
        {filename && (
          <>
            <span className="text-border select-none">/</span>
            <span className="font-mono text-[12px] text-text-dim truncate" title={filename}>
              {displayName}
            </span>
            <div
              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${SAVE_STATUS_COLOR[saveStatus]}`}
              title={saveStatus}
            />
          </>
        )}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <select
          value={theme}
          onChange={e => onThemeChange(e.target.value as DiagramTheme)}
          title="Diagram theme"
          className="bg-surface2 border border-border text-text-dim font-sans text-[12px] px-2 py-1.5 rounded-md cursor-pointer outline-none hover:border-accent transition-colors"
        >
          <option value="dark">dark</option>
          <option value="default">light</option>
          <option value="neutral">neutral</option>
          <option value="forest">forest</option>
          <option value="base">base</option>
        </select>

        <div className="w-px h-5 bg-border" />

        {canUseFiles && (
          <>
            <Btn onClick={onNew} title="New file">{ICON_NEW} New</Btn>
            <RecentDropdown handles={recentHandles} onOpen={onOpen} onBrowse={onBrowse} />
            <Btn onClick={onSave} title="Save file (⌘S or Ctrl+S)">{ICON_SAVE} Save</Btn>
            <div className="w-px h-5 bg-border" />
          </>
        )}

        <Btn onClick={onExportSVG} title="Export as SVG">{ICON_EXPORT} SVG</Btn>
        <Btn onClick={onExportPNG} title="Export as PNG">{ICON_EXPORT} PNG</Btn>
        <Btn onClick={onCopy} title="Copy SVG to clipboard">{ICON_COPY} Copy</Btn>

        <div className="w-px h-5 bg-border" />

        <a
          href="https://github.com/PhilOlivier/mermaid-editor"
          target="_blank"
          rel="noreferrer"
          className="text-text-dim text-[12px] font-medium whitespace-nowrap hover:text-text"
        >
          Code
        </a>
      </div>
    </header>
  )
}

function Btn({ onClick, title, children }: {
  onClick: () => void
  title?: string
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-transparent text-text-dim font-sans text-[12px] font-medium cursor-pointer transition-all whitespace-nowrap hover:border-accent hover:text-text hover:bg-accent-dim"
    >
      {children}
    </button>
  )
}
