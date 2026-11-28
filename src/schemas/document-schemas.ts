import { z } from 'zod'
import { onlyDigits } from '@/lib/utils/format'

const allSame = (d: string) => /^(\d)\1+$/.test(d)

export function isValidCpf(value: string) {
  const d = onlyDigits(value)
  if (d.length !== 11 || allSame(d)) return false
  const check = (len: number) => {
    let sum = 0
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i)
    const rest = (sum * 10) % 11
    return rest === 10 ? 0 : rest
  }
  return check(9) === Number(d[9]) && check(10) === Number(d[10])
}

export function isValidCnpj(value: string) {
  const d = onlyDigits(value)
  if (d.length !== 14 || allSame(d)) return false
  const check = (len: number) => {
    const weights =
      len === 12 ?
        [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    const sum = weights.reduce((acc, w, i) => acc + Number(d[i]) * w, 0)
    const rest = sum % 11
    return rest < 2 ? 0 : 11 - rest
  }
  return check(12) === Number(d[12]) && check(13) === Number(d[13])
}

/** Campo de CNPJ: aceita com máscara, devolve só dígitos. */
export const cnpjField = z
  .string()
  .transform(onlyDigits)
  .refine(isValidCnpj, 'CNPJ inválido. Confira os números.')

/** Campo de CPF ou CNPJ do tomador: aceita com máscara, devolve só dígitos. */
export const documentField = z
  .string()
  .transform(onlyDigits)
  .refine(
    (d) => (d.length === 11 ? isValidCpf(d) : isValidCnpj(d)),
    'CPF ou CNPJ inválido. Confira os números.'
  )

/** Texto opcional: string vazia vira undefined (o back não aceita ""). */
export const optionalText = z
  .string()
  .trim()
  .transform((v) => (v === '' ? undefined : v))
  .optional()

export const optionalEmail = z
  .string()
  .trim()
  .refine((v) => v === '' || z.email().safeParse(v).success, 'E-mail inválido.')
  .transform((v) => (v === '' ? undefined : v))
  .optional()

export const optionalPhone = z
  .string()
  .transform(onlyDigits)
  .refine(
    (d) => d === '' || d.length === 10 || d.length === 11,
    'Telefone com DDD, 10 ou 11 números.'
  )
  .transform((d) => (d === '' ? undefined : d))
  .optional()
