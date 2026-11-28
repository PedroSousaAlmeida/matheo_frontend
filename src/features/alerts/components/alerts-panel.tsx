import { useState } from 'react'
import { Link } from 'react-router'
import { Notice } from '@/components/_shared/notice'
import { Button } from '@/components/ui/button'
import { useAlerts } from '../hooks/alerts-hooks'
import type { AlertCode } from '../types/alerts-types'

const ACTIONS: Partial<Record<AlertCode, { to: string; label: string }>> = {
  CERTIFICATE_MISSING: { to: '/empresa', label: 'Enviar certificado' },
  CERTIFICATE_EXPIRED: { to: '/empresa', label: 'Enviar novo' },
  CERTIFICATE_EXPIRING: { to: '/empresa', label: 'Trocar certificado' },
  INVOICES_PENDING: { to: '/notas?status=PENDING', label: 'Ver notas' },
}

/**
 * Avisos da empresa. Críticos ficam fixos; os demais podem ser dispensados
 * nesta visita (a dispensa não é salva no back).
 */
export function AlertsPanel() {
  const alerts = useAlerts()
  const [dismissed, setDismissed] = useState<AlertCode[]>([])
  const visible = (alerts.data ?? []).filter(
    (alert) => alert.severity === 'critical' || !dismissed.includes(alert.code)
  )
  if (!visible.length) return null

  return (
    <section
      aria-label="Avisos"
      className="space-y-2"
    >
      {visible.map((alert) => {
        const action = ACTIONS[alert.code]
        return (
          <Notice
            key={alert.code}
            tone={alert.severity}
            action={
              action && (
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                >
                  <Link to={action.to}>{action.label}</Link>
                </Button>
              )
            }
            onDismiss={
              alert.severity === 'critical' ?
                undefined
              : () => setDismissed((codes) => [...codes, alert.code])
            }
          >
            {alert.message}
          </Notice>
        )
      })}
    </section>
  )
}
