import * as Icons from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const ICON_MAP = Icons as unknown as Record<string, LucideIcon>

export function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name] ?? Icons.Circle
  return <Icon className={className} />
}
