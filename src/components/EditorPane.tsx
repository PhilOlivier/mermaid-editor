import { useCallback } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { oneDark } from '@codemirror/theme-one-dark'
import { EditorView } from 'codemirror'
import type { RenderStatus } from '../lib/types'

interface EditorPaneProps {
  content: string
  onChange: (value: string) => void
  status: RenderStatus
  error: string
  collapsed: boolean
  onToggleCollapse: () => void
}

const CHEVRON_LEFT = (
  <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <polyline points="15,18 9,12 15,6"/>
  </svg>
)

const STATUS_COLOR: Record<RenderStatus, string> = {
  ok:      'bg-success',
  pending: 'bg-[#ffb347]',
  error:   'bg-error',
}

const extensions = [
  markdown(),
  EditorView.lineWrapping,
]

export default function EditorPane({
  content, onChange, status, error, collapsed, onToggleCollapse,
}: EditorPaneProps) {
  const handleChange = useCallback((value: string) => {
    onChange(value)
  }, [onChange])

  return (
    <div className="flex flex-col h-full border-r border-border overflow-hidden min-w-0">
      {/* Pane header */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-surface2 border-b border-border text-[11px] font-mono text-text-dim tracking-[0.06em] uppercase flex-shrink-0 select-none">
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleCollapse}
            title="Collapse editor (C)"
            className="w-5 h-5 rounded border border-border bg-transparent text-text-dim cursor-pointer flex items-center justify-center transition-all hover:border-accent hover:text-text hover:bg-accent-dim"
            style={{ transform: collapsed ? 'rotate(180deg)' : undefined, transition: 'transform 0.25s cubic-bezier(0.4,0,0.2,1)' }}
          >
            {CHEVRON_LEFT}
          </button>
          <span>diagram source</span>
        </div>

        <div className="flex items-center gap-3">
          <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 transition-colors ${STATUS_COLOR[status]}`} />
        </div>
      </div>

      {/* Editor body */}
      <div className={`flex flex-col flex-1 overflow-hidden transition-opacity ${collapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <div className="flex-1 overflow-hidden [&_.cm-editor]:h-full [&_.cm-scroller]:overflow-auto [&_.cm-editor.cm-focused]:outline-none">
          <CodeMirror
            value={content}
            onChange={handleChange}
            theme={oneDark}
            extensions={extensions}
            height="100%"
            basicSetup={{
              lineNumbers: true,
              highlightActiveLineGutter: true,
              foldGutter: false,
              dropCursor: false,
              allowMultipleSelections: false,
              indentOnInput: true,
              bracketMatching: true,
              closeBrackets: false,
              autocompletion: false,
              rectangularSelection: false,
              crosshairCursor: false,
              highlightActiveLine: true,
              highlightSelectionMatches: false,
              closeBracketsKeymap: false,
              searchKeymap: false,
              completionKeymap: false,
              lintKeymap: false,
            }}
            style={{ height: '100%', fontSize: '13px' }}
          />
        </div>

        {error && (
          <div className="px-3.5 py-2 bg-error/8 border-t border-error/20 font-mono text-[11px] text-error leading-relaxed flex-shrink-0 max-h-20 overflow-y-auto">
            ⚠ {error}
          </div>
        )}
      </div>
    </div>
  )
}
