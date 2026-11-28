import { NavLink } from 'react-router'
import { cn } from '@/lib/utils/cn'
import { BrandMark } from './brand-mark'
import { NAV_ITEMS } from './nav-items'
import { UserMenu } from './user-menu'

export function AppSidebar() {
  return (
    <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
      <div className="px-5 pt-6 pb-8">
        <BrandMark />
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
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium outline-none hover:bg-sidebar-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    isActive && 'bg-sidebar-accent text-sidebar-accent-foreground'
                  )
                }
              >
                <Icon className="size-4" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t border-sidebar-border p-3">
        <UserMenu />
      </div>
    </aside>
  )
}
