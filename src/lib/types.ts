export type DiagramTheme = 'dark' | 'default' | 'neutral' | 'forest' | 'base'

export type RenderStatus = 'ok' | 'pending' | 'error'

export interface RecentHandle {
  handle: FileSystemFileHandle
  name: string
  openedAt: number
}

const TYPE_MAP: Record<string, string> = {
  flowchart:       'flowchart',
  graph:           'flowchart',
  sequencediagram: 'sequence',
  erdiagram:       'er',
  gantt:           'gantt',
  classdiagram:    'class',
  statediagram:    'state',
  pie:             'pie',
  gitgraph:        'git',
  mindmap:         'mindmap',
  timeline:        'timeline',
  block:           'block',
  xychart:         'xy-chart',
}

export function detectDiagramType(source: string): string {
  const firstWord = source
    .split('\n')
    .find(line => line.trim() && !line.trim().startsWith('%%'))
    ?.trim()
    .split(/\s+/)[0]
    ?.toLowerCase()

  if (!firstWord) return ''
  return TYPE_MAP[firstWord] ?? firstWord
}
