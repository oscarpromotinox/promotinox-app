import type { Estatus } from '@/lib/types'

const config: Record<Estatus, { label: string; bg: string; text: string; dot: string }> = {
  'En fabricación': {
    label: 'En fabricación',
    bg:   'bg-st-fab-bg',
    text: 'text-st-fab',
    dot:  'bg-st-fab',
  },
  'En instalación': {
    label: 'En instalación',
    bg:   'bg-st-ins-bg',
    text: 'text-st-ins',
    dot:  'bg-st-ins',
  },
  Entregado: {
    label: 'Entregado',
    bg:   'bg-st-ent-bg',
    text: 'text-st-ent',
    dot:  'bg-st-ent',
  },
}

interface Props {
  estatus: Estatus
  size?: 'sm' | 'md'
}

export default function StatusBadge({ estatus, size = 'md' }: Props) {
  const c = config[estatus]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold
        ${c.bg} ${c.text}
        ${size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-1'}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${c.dot}`} />
      {c.label}
    </span>
  )
}
