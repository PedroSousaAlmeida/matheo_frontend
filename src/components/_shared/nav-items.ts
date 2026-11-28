import { Building2, FileText, House, Users, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

/** Itens da navegação principal. Cada feature nova acrescenta o seu aqui. */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Início', icon: House },
  { to: '/notas', label: 'Notas', icon: FileText },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/empresa', label: 'Empresa', icon: Building2 },
]
