import { Check } from 'lucide-react'

/**
 * Ilustração da tela de login: uma NFS-e recém-emitida, em papel de recibo.
 * Dados fictícios, só decorativos.
 */
export function IssuedInvoiceIllustration() {
  return (
    <figure
      aria-hidden="true"
      className="relative w-full max-w-[19rem] rotate-[-3deg] motion-safe:animate-in motion-safe:duration-700 motion-safe:fade-in motion-safe:slide-in-from-bottom-6"
    >
      <div className="rounded-t-lg bg-card px-6 pt-6 pb-5 text-card-foreground shadow-[0_24px_48px_-24px_rgb(122_53_16/0.45)]">
        <div className="flex items-baseline justify-between text-xs text-muted-foreground">
          <span>NFS-e nº 000128</span>
          <span>27/11/2026</span>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">Tomador</p>
        <p className="font-medium">Studio Ana Lima</p>
        <p className="mt-3 text-sm text-muted-foreground">Serviço</p>
        <p className="font-medium">Criação de identidade visual</p>
        <div className="mt-5 border-t border-dashed pt-4">
          <p className="text-sm text-muted-foreground">Valor</p>
          <p className="font-display text-3xl font-bold tabular-nums">
            R$ 1.250,00
          </p>
        </div>
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-success/12 px-3 py-1 text-sm font-medium text-success">
          <Check
            className="size-4"
            strokeWidth={2.5}
          />
          Emitida
        </span>
      </div>
      {/* Borda serrilhada do papel. */}
      <div className="h-3 bg-[radial-gradient(circle_at_8px_0,var(--card)_7px,transparent_7.5px)] bg-size-[16px_12px] bg-repeat-x" />
    </figure>
  )
}
