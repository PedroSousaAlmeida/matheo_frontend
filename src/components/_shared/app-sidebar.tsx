import { Plus } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { Button } from '@/components/ui/button'
import { env } from '@/lib/env'
import { cn } from '@/lib/utils/cn'
import { BrandMark } from './brand-mark'
import { NAV_ITEMS } from './nav-items'
import { UserMenu } from './user-menu'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'focus-ink relative flex items-center gap-3 rounded-[8px] px-3 py-2 text-sm font-medium hover:bg-sidebar-accent/70',
    isActive &&
      'bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-2 before:-left-3 before:w-1 before:rounded-r-full before:bg-primary'
  )

export function AppSidebar() {
  return (
    <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
      <div className="px-5 pt-6 pb-6">
        <Link
          to="/"
          className="rounded outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <BrandMark />
        </Link>
      </div>
      <div className="px-3 pb-4">
        <Button
          asChild
          className="w-full"
        >
          <Link to="/notas/nova">
            <Plus /> Emitir nota
          </Link>
        </Button>
      </div>
      <nav
        aria-label="Principal"
        className="flex-1 px-3"
      >
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={navLinkClass}
              >
                <Icon className="size-4" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {env.useMocks && (
        <p className="mx-3 mb-3 rounded-md border border-dashed border-sidebar-border px-3 py-2 text-xs text-muted-foreground">
          Protótipo com dados de exemplo. Nada é enviado à Receita.
        </p>
      )}
      <div className="border-t border-sidebar-border p-3">
        <UserMenu />
      </div>
    </aside>
  )
}

/** Navegação do celular, fixa embaixo da tela. */
export function MobileNav() {
  return (
    <nav
      aria-label="Principal no celular"
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 py-2 text-xs text-muted-foreground outline-none focus-visible:bg-sidebar-accent',
                  isActive && 'font-medium text-sidebar-accent-foreground'
                )
              }
            >
              <Icon className="size-5" />
              {label}
            </NavLink>
          </li>
        ))}
        <li>
          <Link
            to="/notas/nova"
            className="flex flex-col items-center gap-1 py-2 text-xs font-medium text-sidebar-accent-foreground outline-none focus-visible:bg-sidebar-accent"
          >
            <span className="grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
              <Plus className="size-4" />
            </span>
            Emitir
          </Link>
        </li>
      </ul>
    </nav>
  )
}
