const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})
const date = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' })
const dateTime = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
})

export const onlyDigits = (value: string) => value.replace(/\D/g, '')

/** "1250.5" ou 1250.5 → "R$ 1.250,50". */
export function formatCurrency(value: string | number) {
  const amount = typeof value === 'number' ? value : Number(value)
  return currency.format(Number.isFinite(amount) ? amount : 0)
}

export const formatDate = (iso: string) => date.format(new Date(iso))
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))

/**
 * Documento como o back guarda: letras maiúsculas e números, sem máscara.
 * O CNPJ pode ter letras desde jul/2026 (IN RFB 2.229/2024); o CPF não.
 */
export const normalizeDocument = (value: string) =>
  value.toUpperCase().replace(/[^0-9A-Z]/g, '')

/** CPF: até 11 caracteres, todos números. O resto é tratado como CNPJ. */
export const isCpfShaped = (documento: string) => /^\d{0,11}$/.test(documento)

const applyMask = (value: string, cuts: number[], separators: string[]) =>
  cuts
    .map((start, i) => value.slice(start, cuts[i + 1]))
    .filter(Boolean)
    .reduce((masked, part, i) =>
      i === 0 ? part : masked + separators[i - 1] + part
    )

/** Máscara de CPF (000.000.000-00) ou CNPJ, numérico ou alfanumérico (12.ABC.345/01DE-35). */
export function formatDocument(value: string) {
  const d = normalizeDocument(value).slice(0, 14)
  if (!d) return ''
  return isCpfShaped(d) ?
      applyMask(d, [0, 3, 6, 9], ['.', '.', '-'])
    : applyMask(d, [0, 2, 5, 8, 12], ['.', '.', '/', '-'])
}

/** (11) 99999-9999 ou (11) 3333-4444. */
export function formatPhone(value: string) {
  const d = onlyDigits(value).slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  const local = d.slice(2)
  const split = local.length > 8 ? 5 : 4
  const tail = local.slice(split)
  return `(${d.slice(0, 2)}) ${local.slice(0, split)}${tail ? `-${tail}` : ''}`
}

/** Dias inteiros de hoje até a data (negativo se já passou). */
export function daysUntil(iso: string, now = new Date()) {
  const ms = new Date(iso).getTime() - now.getTime()
  return Math.ceil(ms / 86_400_000)
}

export const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

/** Máscara de dinheiro digitado da direita: "125050" → "1.250,50". */
export function formatMoneyInput(value: string) {
  const digits = onlyDigits(value)
    .replace(/^0+(?=\d)/, '')
    .slice(0, 12)
  if (!digits) return ''
  const cents = Number(digits) / 100
  return cents.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

/** "1.250,50" → 1250.5. */
export const parseMoney = (value: string) =>
  Number(onlyDigits(value) || '0') / 100

/** Código nacional de tributação: "010101" → "01.01.01". */
export function formatTaxCode(value: string) {
  const d = onlyDigits(value).slice(0, 6)
  return d
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{2})\.(\d{2})(\d)/, '$1.$2.$3')
}

/**
 * Busca que parece documento ("529.982", "12.ABC.345") vira o formato do back
 * (maiúsculas, sem máscara). Nome ("Padaria", "Studio 2") fica como está.
 * Parece documento: tem número e não tem espaço entre as palavras.
 */
export function normalizeSearch(value: string) {
  const trimmed = value.trim()
  const looksLikeDocument =
    /\d/.test(trimmed) && /^[0-9A-Za-z][0-9A-Za-z.\-/]*$/.test(trimmed)
  return looksLikeDocument ? normalizeDocument(trimmed) : trimmed
}
