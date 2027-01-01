import { canUseFiles } from '../hooks/useFile'

export default function Notice() {
  return (
    <div>
      <p className={`${NOTICE} md:hidden`}>
        This editor works best on a computer.
      </p>
      {!canUseFiles && (
        <p className={`${NOTICE} hidden md:block`}>
          This browser can't open or save files on your computer. Use Chrome or Edge for that.
          Here you can still write a diagram and export it as SVG or PNG.
        </p>
      )}
    </div>
  )
}

const NOTICE = 'm-0 px-5 py-2 border-b border-border bg-accent-dim text-text text-[13px]'
