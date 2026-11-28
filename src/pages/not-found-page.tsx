import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export default function NotFoundPage() {
  return (
    <section className="grid min-h-[60svh] place-items-center text-center">
      <div className="max-w-sm space-y-4">
        <p className="font-display text-7xl font-bold text-brand-tint">404</p>
        <h1 className="text-2xl font-semibold">Página não encontrada</h1>
        <p className="text-muted-foreground">
          O endereço pode ter mudado ou sido digitado errado.
        </p>
        <Button asChild>
          <Link to="/">Voltar para o início</Link>
        </Button>
      </div>
    </section>
  )
}
