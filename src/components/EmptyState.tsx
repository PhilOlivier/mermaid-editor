import type { RecentHandle } from '../lib/types'

interface EmptyStateProps {
  recent?: RecentHandle
  hasFile: boolean
  onOpen: (h: FileSystemFileHandle) => void
  onBrowse?: () => void
}

export default function EmptyState({ recent, hasFile, onOpen, onBrowse }: EmptyStateProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center p-8 pointer-events-none">
      <div className="max-w-[340px] text-center text-[14px] leading-relaxed pointer-events-auto">
        <p className="m-0 mb-2 text-text">
          {hasFile || !onBrowse
            ? 'Write or paste a Mermaid diagram on the left.'
            : 'Write or paste a Mermaid diagram on the left, or open a file.'}
        </p>
        <p className="m-0 mb-4 text-[#9a9aae]">
          Your diagrams stay on your computer.
          <br />
          <a
            href="https://mermaid.js.org/intro/syntax-reference.html"
            target="_blank"
            rel="noreferrer"
            className="text-[#a99dff] underline"
          >
            Mermaid syntax guide
          </a>
        </p>
        {!hasFile && onBrowse && (
          <div className="flex flex-wrap justify-center gap-2">
            <button onClick={onBrowse} className={BUTTON}>Open a file</button>
            {recent && (
              <button onClick={() => onOpen(recent.handle)} className={`${BUTTON} max-w-full truncate`}>
                Reopen {recent.name}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

const BUTTON = 'px-3 py-1.5 rounded-md border border-border bg-surface2 text-text font-sans text-[13px] cursor-pointer hover:border-accent hover:bg-accent-dim'
