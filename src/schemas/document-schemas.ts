import { z } from 'zod'
import { isCpfShaped, normalizeDocument, onlyDigits } from '@/lib/utils/format'

const allSame = (d: string) => /^(.)\1+$/.test(d)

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

/**
 * CNPJ numérico ou alfanumérico (IN RFB 2.229/2024): 12 caracteres A-Z/0-9 e
 * 2 dígitos verificadores. Cada caractere vale o código ASCII menos 48
 * (0-9 continuam 0-9, A=17 ... Z=42); pesos e módulo 11 de sempre.
 */
export function isValidCnpj(value: string) {
  const c = normalizeDocument(value)
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || allSame(c)) return false
  const check = (len: number) => {
    const weights =
      len === 12 ?
        [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    const sum = weights.reduce((acc, w, i) => acc + (c.charCodeAt(i) - 48) * w, 0)
    const rest = sum % 11
    return rest < 2 ? 0 : 11 - rest
  }
  return check(12) === Number(c[12]) && check(13) === Number(c[13])
}

/** Campo de CNPJ: aceita máscara e minúsculas; devolve no formato do back. */
export const cnpjField = z
  .string()
  .transform(normalizeDocument)
  .refine(isValidCnpj, 'CNPJ inválido. Confira o que foi digitado.')

/** CPF (só números) ou CNPJ (com ou sem letras), já normalizado. */
export const isValidDocument = (documento: string) =>
  isCpfShaped(documento) ? isValidCpf(documento) : isValidCnpj(documento)

/** Campo de CPF ou CNPJ do tomador: aceita máscara; devolve no formato do back. */
export const documentField = z
  .string()
  .transform(normalizeDocument)
  .refine(isValidDocument, 'CPF ou CNPJ inválido. Confira o que foi digitado.')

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
