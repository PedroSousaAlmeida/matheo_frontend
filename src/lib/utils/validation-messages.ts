/**
 * O back valida em inglês ("cnpj must be a valid CNPJ"). A tela nunca mostra
 * esse texto: a frase em português sai do nome do campo, que é a primeira
 * palavra da mensagem e igual ao nome no DTO do back.
 */
const FIELD_MESSAGES: Record<string, string> = {
  cnpj: 'CNPJ inválido. Confira o que foi digitado.',
  documento: 'CPF ou CNPJ inválido. Confira o que foi digitado.',
  tomadorDocumento:
    'CPF ou CNPJ do cliente inválido. Confira o que foi digitado.',
  razaoSocial: 'A razão social precisa ter entre 2 e 150 caracteres.',
  nome: 'O nome precisa ter entre 2 e 150 caracteres.',
  tomadorNome: 'O nome do cliente precisa ter entre 2 e 150 caracteres.',
  email: 'E-mail inválido.',
  tomadorEmail: 'E-mail do cliente inválido.',
  telefone: 'Telefone com DDD, 10 ou 11 números.',
  codigoMunicipio: 'Escolha o estado e a cidade.',
  inscricaoMunicipal: 'Inscrição municipal inválida.',
  descricao: 'A descrição precisa ter entre 1 e 2000 caracteres.',
  valor: 'Valor inválido. Use um valor maior que zero, com até 2 casas.',
  codigoTributacao: 'Código de tributação no formato 00.00.00.',
  motivo: 'O motivo precisa ter entre 15 e 255 caracteres.',
  password: 'Informe a senha do certificado.',
  file: 'Escolha o arquivo do certificado (.pfx).',
}

export const GENERIC_VALIDATION_MESSAGE =
  'Algum dado está inválido. Confira os campos e tente de novo.'

/** "telefone must be 10 or 11 digits" → "Telefone com DDD, 10 ou 11 números." */
export function translateValidationDetail(detail: string): string {
  const field = detail.trim().split(/[\s.]/)[0] ?? ''
  return FIELD_MESSAGES[field] ?? GENERIC_VALIDATION_MESSAGE
}
