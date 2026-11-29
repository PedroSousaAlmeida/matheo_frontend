import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useDeleteCustomer } from '../hooks/customers-hooks'
import type { Customer } from '../types/customers-types'

export function DeleteCustomerDialog({
  open,
  customer,
  onOpenChange,
}: {
  open: boolean
  customer: Customer | null
  onOpenChange: (open: boolean) => void
}) {
  const remove = useDeleteCustomer()
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Excluir {customer?.nome}?</DialogTitle>
          <DialogDescription>
            O cliente sai da sua lista. As notas já emitidas para ele continuam
            guardadas, com PDF e XML.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Voltar</Button>
          </DialogClose>
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={() =>
              customer &&
              remove.mutate(customer.id, { onSuccess: () => onOpenChange(false) })
            }
          >
            {remove.isPending ? 'Excluindo…' : 'Excluir cliente'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
