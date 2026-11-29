/**
 * Preenche com dados da consulta só os campos que a pessoa não mexeu: os
 * vazios e os que ainda têm o valor da consulta anterior (trocar de CNPJ
 * troca esses campos). Devolve se algum campo mudou.
 */
export function fillUntouched<F extends string>(
  found: Record<F, string>,
  current: (field: F) => string,
  set: (field: F, value: string) => void,
  last: { current: Partial<Record<F, string>> }
): boolean {
  let changed = false
  for (const field of Object.keys(found) as F[]) {
    const value = current(field) ?? ''
    if (
      (value === '' || value === last.current[field]) &&
      value !== found[field]
    ) {
      set(field, found[field])
      changed = true
    }
  }
  last.current = found
  return changed
}
