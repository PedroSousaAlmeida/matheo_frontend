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

/** Máscara de CPF (11) ou CNPJ (14) conforme a quantidade de dígitos. */
export function formatDocument(value: string) {
  const d = onlyDigits(value).slice(0, 14)
  if (d.length <= 11)
    return d
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
  return d
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2')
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
 * Busca digitada com máscara de CPF/CNPJ ("529.982") vira só dígitos, como o
 * back guarda o documento. Texto com letras fica como está.
 */
export function normalizeSearch(value: string) {
  const trimmed = value.trim()
  return /^[\d.\-/\s]+$/.test(trimmed) ? onlyDigits(trimmed) : trimmed
}
