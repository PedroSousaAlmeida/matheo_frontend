import { describe, expect, it } from 'vitest'
import { computeAlerts, loadDb, saveDb, seed, type MockDb } from './mock-db'

const NOW = new Date('2026-11-27T12:00:00Z').getTime()
const DAY = 86_400_000

function withCompany(changes: Partial<NonNullable<MockDb['company']>>): MockDb {
  const db = seed('completo', NOW)
  db.company = { ...db.company!, ...changes }
  db.invoices = []
  return db
}

describe('seed', () => {
  it('cenário novo começa sem empresa', () => {
    expect(seed('novo')).toEqual({ company: null, customers: [], invoices: [] })
  })

  it('cenário completo tem empresa, clientes e notas de todos os status', () => {
    const db = seed('completo', NOW)
    expect(db.company?.hasCertificate).toBe(true)
    expect(db.customers).toHaveLength(7)
    const statuses = new Set(db.invoices.map((i) => i.status))
    expect([...statuses].sort()).toEqual([
      'CANCELLED',
      'ISSUED',
      'PENDING',
      'REJECTED',
    ])
  })
})

describe('computeAlerts (mesma regra do GET /alerts)', () => {
  it('sem empresa não há avisos', () => {
    expect(computeAlerts(seed('novo'), NOW)).toEqual([])
  })

  it('certificado ausente', () => {
    const codes = computeAlerts(withCompany({ hasCertificate: false }), NOW).map(
      (a) => a.code
    )
    expect(codes).toContain('CERTIFICATE_MISSING')
  })

  it('certificado vencido e teste vencido vêm primeiro, como críticos', () => {
    const alerts = computeAlerts(
      withCompany({
        certificateExpiry: new Date(NOW - DAY).toISOString(),
        trialEndsAt: new Date(NOW - DAY).toISOString(),
      }),
      NOW
    )
    expect(alerts.map((a) => [a.code, a.severity])).toEqual([
      ['CERTIFICATE_EXPIRED', 'critical'],
      ['TRIAL_EXPIRED', 'critical'],
    ])
  })

  it('certificado e teste perto do fim, no singular quando falta 1 dia', () => {
    const alerts = computeAlerts(
      withCompany({
        certificateExpiry: new Date(NOW + DAY).toISOString(),
        trialEndsAt: new Date(NOW + 3 * DAY).toISOString(),
      }),
      NOW
    )
    expect(alerts.map((a) => a.message)).toEqual([
      'Seu certificado digital vence em 1 dia.',
      'Seu período de teste termina em 3 dias.',
    ])
  })

  it('plano ativo e certificado longe do vencimento não geram aviso', () => {
    const db = withCompany({
      plan: 'ACTIVE',
      certificateExpiry: new Date(NOW + 200 * DAY).toISOString(),
    })
    expect(computeAlerts(db, NOW)).toEqual([])
  })

  it('notas paradas há mais de 10 minutos', () => {
    const db = seed('completo', NOW)
    db.invoices[0]!.createdAt = new Date(NOW - 11 * 60_000).toISOString()
    expect(computeAlerts(db, NOW).map((a) => a.code)).toContain(
      'INVOICES_PENDING'
    )
  })
})

describe('loadDb', () => {
  it('guarda e relê o estado, e recomeça com o cenário pedido', () => {
    const db = loadDb(localStorage, 'novo')
    expect(db.company).toBeNull()
    db.customers.push(seed('completo').customers[0]!)
    saveDb(localStorage, db)
    expect(loadDb(localStorage).customers).toHaveLength(1)
  })

  it('sem estado salvo, ou com estado corrompido, usa o cenário completo', () => {
    expect(loadDb(localStorage).company).not.toBeNull()
    localStorage.setItem('matheo-mocks-v1', '{quebrado')
    expect(loadDb(localStorage).company).not.toBeNull()
  })
})
