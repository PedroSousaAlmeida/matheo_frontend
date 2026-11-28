/** UFs com o prefixo IBGE (os 2 primeiros dígitos do código do município). */
export const UFS = [
  ['RO', '11'],
  ['AC', '12'],
  ['AM', '13'],
  ['RR', '14'],
  ['PA', '15'],
  ['AP', '16'],
  ['TO', '17'],
  ['MA', '21'],
  ['PI', '22'],
  ['CE', '23'],
  ['RN', '24'],
  ['PB', '25'],
  ['PE', '26'],
  ['AL', '27'],
  ['SE', '28'],
  ['BA', '29'],
  ['MG', '31'],
  ['ES', '32'],
  ['RJ', '33'],
  ['SP', '35'],
  ['PR', '41'],
  ['SC', '42'],
  ['RS', '43'],
  ['MS', '50'],
  ['MT', '51'],
  ['GO', '52'],
  ['DF', '53'],
] as const

export type Uf = (typeof UFS)[number][0]

export const UF_SIGLAS: Uf[] = UFS.map(([uf]) => uf).sort()

/** UF de um código IBGE de município ("3550308" → "SP"). */
export function ufFromMunicipality(codigo: string | null | undefined): Uf | null {
  if (!codigo) return null
  return UFS.find(([, prefix]) => codigo.startsWith(prefix))?.[0] ?? null
}

const LOWER = new Set(['de', 'da', 'do', 'das', 'dos', 'e', "d'"])

/**
 * Nome de lugar como as pessoas escrevem: "SÃO JOSÉ DOS CAMPOS" →
 * "São José dos Campos". Nomes já com minúsculas ficam como estão.
 */
export function placeName(nome: string) {
  if (nome !== nome.toUpperCase()) return nome
  return nome
    .toLowerCase()
    .split(' ')
    .map((word, i) =>
      i > 0 && LOWER.has(word) ?
        word
      : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ')
}
