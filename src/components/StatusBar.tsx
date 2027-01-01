import { detectDiagramType } from '../lib/types'
import type { RenderStatus } from '../lib/types'
import type { SaveStatus } from '../hooks/useFile'

interface StatusBarProps {
  status: RenderStatus
  saveStatus: SaveStatus
  saveError: string
  content: string
  zoom: number
}

const RENDER_COLOR: Record<RenderStatus, string> = {
  ok:      'bg-success',
  pending: 'bg-[#ffb347]',
  error:   'bg-error',
}

const RENDER_LABEL: Record<RenderStatus, string> = {
  ok:      'ok',
  pending: 'pending',
  error:   'error',
}

const SAVE_LABEL: Record<SaveStatus, string | null> = {
  saved:  null,
  saving: 'saving…',
  error:  'file error',
}

const SAVE_TEXT_COLOR: Record<SaveStatus, string> = {
  saved:  '',
  saving: 'text-[#ffb347]',
  error:  'text-error',
}

export default function StatusBar({ status, saveStatus, saveError, content, zoom }: StatusBarProps) {
  const diagramType = detectDiagramType(content)
  const saveLabel   = saveStatus === 'error' ? `file error: ${saveError}` : SAVE_LABEL[saveStatus]

  return (
    <div className="flex items-center gap-4 px-4 h-7 border-t border-border bg-surface font-mono text-[11px] text-text-dim flex-shrink-0 select-none">
      <div className="flex items-center gap-1.5">
        <div className={`w-1.5 h-1.5 rounded-full ${RENDER_COLOR[status]}`} />
        <span>{RENDER_LABEL[status]}</span>
      </div>

      {saveLabel && (
        <>
          <span className="text-border">·</span>
          <span className={`${SAVE_TEXT_COLOR[saveStatus]} truncate`} title={saveLabel}>{saveLabel}</span>
        </>
      )}

      {diagramType && (
        <>
          <span className="text-border">·</span>
          <span>{diagramType}</span>
        </>
      )}

      <span className="text-border">·</span>
      <span>{zoom}%</span>

      <div className="ml-auto hidden md:block text-text-dim text-[10px]">
        C — toggle editor · F — fit view · Space+drag — pan · scroll — zoom
      </div>
    </div>
  )
}
