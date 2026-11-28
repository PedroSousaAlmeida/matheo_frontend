import { useAuth } from '@/features/auth'
import { firstName } from '@/lib/utils/names'

export default function HomePage() {
  const { user } = useAuth()
  return (
    <section className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold sm:text-4xl">
          Olá, {firstName(user?.name ?? 'você')}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Aqui você vai acompanhar o que emitiu no mês e o quanto falta para o
          teto do MEI.
        </p>
      </header>
      <div className="rounded-xl border border-dashed bg-card p-8 sm:p-10">
        <h2 className="text-xl font-semibold">Seu painel está sendo preparado</h2>
        <p className="mt-2 max-w-prose text-muted-foreground">
          Em breve você emite notas, cadastra clientes e envia o certificado
          digital por aqui.
        </p>
      </div>
    </section>
  )
}
