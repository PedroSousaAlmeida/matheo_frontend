import { Plus } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { Button } from '@/components/ui/button'
import { useMyCompany } from '@/features/company'
import { useInvoiceSummary } from '@/features/invoices'
import { env } from '@/lib/env'
import { cn } from '@/lib/utils/cn'
import { formatDocument, plural } from '@/lib/utils/format'
import { BrandMark } from './brand-mark'
import { NAV_ITEMS } from './nav-items'
import { UserMenu } from './user-menu'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'focus-ink relative flex items-center gap-3 rounded-[8px] px-3 py-2 text-sm font-medium text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent/70 hover:text-sidebar-foreground',
    // Item ativo: uma aba de papel que se abre para a página.
    isActive &&
      'z-10 -mr-[calc(0.75rem+7px)] rounded-r-none border border-r-0 border-sidebar-border bg-background text-foreground shadow-[-2px_1px_0_rgb(58_26_4/0.04)] hover:bg-background [&>svg]:text-brand-strong'
  )

const daysLeft = (iso: string) =>
  Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000)

/** A empresa logada e a situação do plano, no topo da barra. */
function CompanyCard() {
  const { data: company } = useMyCompany()
  if (!company) return null
  const left = daysLeft(company.trialEndsAt)
  const plan =
    company.plan === 'ACTIVE' ? 'Plano ativo'
    : left > 0 ? `Teste grátis: ${plural(left, 'dia', 'dias')}`
    : 'Teste grátis terminou'
  return (
    <Link
      to="/empresa"
      className="block paper px-3 py-2.5 shadow-none focus-ink hover:border-input"
    >
      <span className="block truncate text-sm font-semibold">
        {company.razaoSocial}
      </span>
      <span className="block text-xs text-muted-foreground tabular-nums">
        {formatDocument(company.cnpj)}
      </span>
      <span
        className={cn(
          'mt-2 inline-flex rounded-[5px] border px-1.5 py-px text-[11px] font-semibold',
          company.plan === 'ACTIVE' ? 'border-success/30 text-success'
          : left > 5 ? 'border-primary/50 bg-brand-soft text-accent-foreground'
          : 'border-warning/40 bg-warning/8 text-warning'
        )}
      >
        {plan}
      </span>
    </Link>
  )
}

/** Mini medidor do teto anual do MEI, no rodapé da barra. */
function MeiMeter() {
  const { data } = useInvoiceSummary()
  if (!data) return null
  const limit = Number(data.annualLimit)
  const used = limit > 0 ? Math.min(1, Number(data.year.total) / limit) : 0
  return (
    <Link
      to="/"
      className="mx-3 mb-3 block rounded-[8px] px-2 py-2 focus-ink hover:bg-sidebar-accent/70"
    >
      <span className="flex items-baseline justify-between text-xs">
        <span className="font-medium">Teto do MEI</span>
        <span className="text-muted-foreground tabular-nums">
          {Math.round(used * 100)}%
        </span>
      </span>
      <span
        role="meter"
        aria-label="Uso do teto do MEI"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(used * 100)}
        className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-card ring-1 ring-sidebar-border ring-inset"
      >
        <span
          className={cn(
            'block h-full rounded-full',
            used >= 0.8 ? 'bg-warning' : 'bg-primary'
          )}
          style={{ width: `${used * 100}%` }}
        />
      </span>
    </Link>
  )
}

export function AppSidebar() {
  const { data: summary } = useInvoiceSummary()
  // Notas que pedem atenção: aguardando a Receita ou rejeitadas.
  const attention =
    summary ? summary.byStatus.PENDING + summary.byStatus.REJECTED : 0

  return (
    <aside className="perforated-right sticky top-0 z-10 hidden h-svh w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
      <div className="px-5 pt-6 pb-5">
        <Link
          to="/"
          className="inline-block rounded-[6px] focus-ink"
        >
          <BrandMark />
        </Link>
      </div>
      <div className="space-y-3 px-3 pb-5">
        <CompanyCard />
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
        className="flex-1 pl-3"
      >
        <ul className="space-y-1 pr-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={navLinkClass}
              >
                <Icon className="size-4" />
                {label}
                {to === '/notas' && attention > 0 && (
                  <span
                    className="ml-auto rounded-[5px] border border-warning/40 bg-warning/10 px-1.5 text-[11px] font-semibold text-warning tabular-nums"
                    aria-label={`${plural(attention, 'nota pede', 'notas pedem')} atenção`}
                  >
                    {attention}
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <MeiMeter />
      {env.useMocks && (
        <p className="mx-3 mb-3 px-2 text-[11px] leading-snug text-muted-foreground">
          Protótipo com dados de exemplo. Nada é enviado à Receita.
        </p>
      )}
      <div className="border-t border-dashed border-sidebar-border p-3">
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
