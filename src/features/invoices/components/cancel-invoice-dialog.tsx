import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormField } from '@/components/_shared/form-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { useCancelInvoice } from '../hooks/invoices-hooks'
import { cancelInvoiceSchema } from '../schemas/invoice-schemas'

export function CancelInvoiceDialog({ invoiceId }: { invoiceId: string }) {
  const [open, setOpen] = useState(false)
  const cancel = useCancelInvoice()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(cancelInvoiceSchema),
    defaultValues: { motivo: '' },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) reset()
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">Cancelar nota</Button>
      </DialogTrigger>
      <DialogContent>
        <form
          noValidate
          onSubmit={handleSubmit(({ motivo }) =>
            cancel.mutate(
              { id: invoiceId, motivo },
              { onSuccess: () => setOpen(false) }
            )
          )}
          className="space-y-5"
        >
          <DialogHeader>
            <DialogTitle>Cancelar esta nota?</DialogTitle>
            <DialogDescription>
              O cancelamento vai para a Receita e não pode ser desfeito. A nota
              continua na sua lista, marcada como cancelada.
            </DialogDescription>
          </DialogHeader>
          <FormField
            id="motivo"
            label="Motivo do cancelamento"
            hint="Entre 15 e 255 caracteres. Ex.: serviço não foi prestado."
            error={errors.motivo?.message}
          >
            <Textarea
              rows={3}
              {...register('motivo')}
            />
          </FormField>
          <DialogFooter>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
              >
                Voltar
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant="destructive"
              disabled={cancel.isPending}
            >
              {cancel.isPending ? 'Cancelando…' : 'Cancelar nota'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
