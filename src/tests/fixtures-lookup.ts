import type {
  CnpjAlert,
  CnpjLookup,
  Municipality,
} from '@/features/lookup/types/lookup-types'
import { apiError, type StubRequest, type StubRoutes } from './api-stub'

/**
 * Respostas de exemplo do GET /lookup/cnpj (formato da API real), um CNPJ por
 * situação:
 * - 48291037000142 MEI ativo (onboarding feliz)
 * - 12ABC34501DE35 MEI ativo com CNPJ alfanumérico (IN RFB 2.229/2024)
 * - 30184756000107 CNPJ baixado (CNPJ_INACTIVE)
 * - 27551983000100 saiu do MEI (CNPJ_EXCLUDED_FROM_MEI)
 * - 61330842000104 sem município (CNPJ_MUNICIPALITY_UNKNOWN)
 * - 99999999000191 consulta fora do ar (503)
 * - qualquer outro CNPJ válido: 404
 */
export const UNAVAILABLE_CNPJ = '99999999000191'

/** UF cuja lista de municípios responde como a BrasilAPI fora do ar (503). */
export const UNAVAILABLE_UF = 'RR'

const MEI_ON = { optante: true, dataOpcao: '2021-03-10', dataExclusao: null }
const MEI_OFF = { optante: false, dataOpcao: null, dataExclusao: null }

function company(
  cnpj: string,
  razaoSocial: string,
  extra: Partial<CnpjLookup> = {}
): CnpjLookup {
  return {
    cnpj,
    razaoSocial,
    nomeFantasia: null,
    situacaoCadastral: 'ATIVA',
    mei: MEI_ON,
    simples: MEI_ON,
    codigoMunicipio: '3550308',
    municipio: 'SÃO PAULO',
    uf: 'SP',
    endereco: {
      cep: '01310100',
      logradouro: 'AVENIDA PAULISTA',
      numero: '1000',
      complemento: null,
      bairro: 'BELA VISTA',
    },
    email: null,
    telefone: null,
    cnaePrincipal: null,
    naturezaJuridica: 'Empresário (Individual)',
    alertas: [],
    ...extra,
  }
}

const alert = (
  code: CnpjAlert['code'],
  severity: CnpjAlert['severity'],
  message: string
): CnpjAlert => ({ code, severity, message })

const NOT_MEI = alert(
  'CNPJ_NOT_MEI',
  'warning',
  'Este CNPJ não aparece como MEI na base pública. Se a empresa foi aberta há pouco, a base pode estar desatualizada.'
)

export const CNPJ_REGISTRY: Record<string, CnpjLookup> = {
  '48291037000142': company(
    '48291037000142',
    'MARINA COSTA FOTOGRAFIA 32145698700',
    {
      nomeFantasia: 'Marina Costa Fotografia',
      codigoMunicipio: '3509502',
      municipio: 'CAMPINAS',
      email: 'contato@marinacosta.com.br',
      telefone: '19988776655',
      cnaePrincipal: {
        codigo: '7420001',
        descricao: 'Atividades de produção de fotografias',
      },
    }
  ),
  '12ABC34501DE35': company('12ABC34501DE35', 'LUCAS PRADO DESIGN 74185296300', {
    codigoMunicipio: '4106902',
    municipio: 'CURITIBA',
    uf: 'PR',
    email: 'lucas@pradodesign.com.br',
    telefone: '41991234567',
  }),
  '30184756000107': company(
    '30184756000107',
    'BRUNO ALVES REFORMAS 98765432100',
    {
      situacaoCadastral: 'BAIXADA',
      alertas: [
        alert(
          'CNPJ_INACTIVE',
          'critical',
          'Este CNPJ está com situação BAIXADA na Receita. Notas para ele podem ser recusadas.'
        ),
      ],
    }
  ),
  '27551983000100': company(
    '27551983000100',
    'CARLA MENDES ESTETICA 45678912300',
    {
      mei: {
        optante: false,
        dataOpcao: '2019-05-02',
        dataExclusao: '2025-12-31',
      },
      codigoMunicipio: '3304557',
      municipio: 'RIO DE JANEIRO',
      uf: 'RJ',
      alertas: [
        alert(
          'CNPJ_EXCLUDED_FROM_MEI',
          'warning',
          'Este CNPJ saiu do MEI em 31/12/2025. Confira o enquadramento com seu contador.'
        ),
      ],
    }
  ),
  '61330842000104': company(
    '61330842000104',
    'JOAO PEDRO SANTOS AULAS 15975345600',
    {
      codigoMunicipio: null,
      municipio: null,
      uf: null,
      alertas: [
        alert(
          'CNPJ_MUNICIPALITY_UNKNOWN',
          'info',
          'Não identificamos o município deste CNPJ. Escolha o estado e a cidade na lista.'
        ),
      ],
    }
  ),
  '11222333000181': company('11222333000181', 'OFICINA DO ZE LTDA', {
    mei: MEI_OFF,
    simples: MEI_OFF,
    naturezaJuridica: 'Sociedade Empresária Limitada',
    alertas: [NOT_MEI],
  }),
  '11444777000161': company('11444777000161', 'PADARIA PAO DOURADO LTDA', {
    mei: MEI_OFF,
    email: 'financeiro@paodourado.com.br',
    naturezaJuridica: 'Sociedade Empresária Limitada',
    alertas: [NOT_MEI],
  }),
}

/** Amostra de municípios por UF (códigos IBGE reais; nomes como a API manda). */
export const MUNICIPALITIES: Record<string, Municipality[]> = Object.fromEntries(
  Object.entries({
    AC: [['1200401', 'RIO BRANCO']],
    AL: [['2704302', 'MACEIÓ']],
    AM: [['1302603', 'MANAUS']],
    AP: [['1600303', 'MACAPÁ']],
    BA: [
      ['2927408', 'SALVADOR'],
      ['2910800', 'FEIRA DE SANTANA'],
    ],
    CE: [['2304400', 'FORTALEZA']],
    DF: [['5300108', 'BRASÍLIA']],
    ES: [['3205309', 'VITÓRIA']],
    GO: [['5208707', 'GOIÂNIA']],
    MA: [['2111300', 'SÃO LUÍS']],
    MG: [
      ['3106200', 'BELO HORIZONTE'],
      ['3118601', 'CONTAGEM'],
      ['3136702', 'JUIZ DE FORA'],
      ['3170206', 'UBERLÂNDIA'],
    ],
    MS: [['5002704', 'CAMPO GRANDE']],
    MT: [['5103403', 'CUIABÁ']],
    PA: [['1501402', 'BELÉM']],
    PB: [['2507507', 'JOÃO PESSOA']],
    PE: [['2611606', 'RECIFE']],
    PI: [['2211001', 'TERESINA']],
    PR: [
      ['4106902', 'CURITIBA'],
      ['4113700', 'LONDRINA'],
      ['4115200', 'MARINGÁ'],
    ],
    RJ: [
      ['3301702', 'DUQUE DE CAXIAS'],
      ['3303302', 'NITERÓI'],
      ['3304557', 'RIO DE JANEIRO'],
    ],
    RN: [['2408102', 'NATAL']],
    RO: [['1100205', 'PORTO VELHO']],
    RR: [['1400100', 'BOA VISTA']],
    RS: [
      ['4305108', 'CAXIAS DO SUL'],
      ['4314902', 'PORTO ALEGRE'],
    ],
    SC: [
      ['4205407', 'FLORIANÓPOLIS'],
      ['4209102', 'JOINVILLE'],
    ],
    SE: [['2800308', 'ARACAJU']],
    SP: [
      ['3509502', 'CAMPINAS'],
      ['3518800', 'GUARULHOS'],
      ['3543402', 'RIBEIRÃO PRETO'],
      ['3547809', 'SANTO ANDRÉ'],
      ['3548500', 'SANTOS'],
      ['3548708', 'SÃO BERNARDO DO CAMPO'],
      ['3549904', 'SÃO JOSÉ DOS CAMPOS'],
      ['3550308', 'SÃO PAULO'],
      ['3552205', 'SOROCABA'],
    ],
    TO: [['1721000', 'PALMAS']],
  }).map(([uf, list]) => [
    uf,
    list.map(([codigo, nome]) => ({ codigo: codigo!, nome: nome! })),
  ])
)

/**
 * GET /lookup/cnpj e /lookup/municipios respondendo com os exemplos acima.
 * CNPJ fora da lista: 404, como a API real para CNPJ não encontrado.
 */
export function lookupRoutes(): StubRoutes {
  return {
    'GET /lookup/cnpj': ({ query }: StubRequest) => {
      const cnpj = (query.cnpj ?? '').toUpperCase().replace(/[\s./-]/g, '')
      if (cnpj === UNAVAILABLE_CNPJ) return apiError(503, 'BrasilAPI unavailable')
      return CNPJ_REGISTRY[cnpj] ?? apiError(404, 'CNPJ not found')
    },
    'GET /lookup/municipios': ({ query }: StubRequest) => {
      const uf = (query.uf ?? '').toUpperCase()
      if (uf === UNAVAILABLE_UF) return apiError(503, 'BrasilAPI unavailable')
      const municipios = MUNICIPALITIES[uf]
      return municipios ? { uf, municipios } : apiError(400, 'Invalid UF')
    },
  }
}
