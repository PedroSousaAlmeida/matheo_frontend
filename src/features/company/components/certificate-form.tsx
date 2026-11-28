import { zodResolver } from '@hookform/resolvers/zod'
import { AxiosError } from 'axios'
import { FileKey2, UploadCloud } from 'lucide-react'
import { useState, type DragEvent } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { FormField } from '@/components/_shared/form-field'
import { Notice } from '@/components/_shared/notice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils/cn'
import { extractErrorMessage } from '@/lib/utils/extract-error-message'
import { useUploadCertificate } from '../hooks/company-hooks'
import {
  certificateSchema,
  type CertificateForm as CertificateFormValues,
} from '../schemas/company-schemas'

function uploadErrorMessage(error: unknown) {
  if (error instanceof AxiosError && error.response?.status === 422)
    return 'A senha não abre este certificado, ou o arquivo não é um A1 válido.'
  return extractErrorMessage(error, 'Não foi possível enviar o certificado.')
}

/** Envio do certificado A1 (.pfx) com arrastar e soltar. */
export function CertificateForm({
  submitLabel = 'Enviar certificado',
  onDone,
  secondaryAction,
}: {
  submitLabel?: string
  onDone?: () => void
  secondaryAction?: React.ReactNode
}) {
  const upload = useUploadCertificate()
  const [dragging, setDragging] = useState(false)
  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<CertificateFormValues>({ resolver: zodResolver(certificateSchema) })
  const file = useWatch({ control, name: 'file' })

  const pick = (picked: File | undefined) => {
    if (picked) setValue('file', picked, { shouldValidate: true })
  }
  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setDragging(false)
    pick(event.dataTransfer.files[0])
  }

  const onSubmit = handleSubmit((values) =>
    upload.mutate(values, {
      onSuccess: () => {
        reset()
        onDone?.()
      },
    })
  )

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-5"
    >
      <div className="space-y-1.5">
        <label
          htmlFor="certificate-file"
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'flex cursor-pointer flex-col items-center gap-2 rounded-[14px] border-2 border-dashed border-input-line/70 bg-card px-6 py-8 text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
            dragging ? 'border-ring bg-brand-soft' : 'hover:bg-brand-soft/60',
            errors.file && 'border-destructive/60'
          )}
        >
          {file ?
            <>
              <FileKey2 className="size-8 text-brand-strong" />
              <span className="font-medium break-all">{file.name}</span>
              <span className="text-sm text-muted-foreground">
                Clique para trocar o arquivo
              </span>
            </>
          : <>
              <UploadCloud className="size-8 text-brand-strong" />
              <span className="font-medium">
                Arraste o arquivo .pfx ou clique para escolher
              </span>
              <span className="text-sm text-muted-foreground">
                Certificado A1 da empresa, até 10 KB
              </span>
            </>
          }
          <input
            id="certificate-file"
            type="file"
            accept=".pfx,.p12,application/x-pkcs12"
            className="sr-only"
            aria-invalid={Boolean(errors.file)}
            aria-describedby={errors.file ? 'certificate-file-error' : undefined}
            onChange={(event) => pick(event.target.files?.[0])}
          />
        </label>
        {errors.file && (
          <p
            id="certificate-file-error"
            className="text-sm text-destructive"
          >
            {errors.file.message}
          </p>
        )}
      </div>
      <FormField
        id="certificate-password"
        label="Senha do certificado"
        hint="É a senha que você definiu ao comprar o certificado."
        error={errors.password?.message}
      >
        <Input
          type="password"
          autoComplete="off"
          {...register('password')}
        />
      </FormField>
      {upload.isError && (
        <Notice tone="critical">{uploadErrorMessage(upload.error)}</Notice>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          disabled={upload.isPending}
        >
          {upload.isPending ? 'Enviando…' : submitLabel}
        </Button>
        {secondaryAction}
      </div>
    </form>
  )
}
