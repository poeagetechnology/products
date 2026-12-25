import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { PlusCircle, Snowflake, RefreshCw, Users, Wallet } from 'lucide-react'
import { db } from '@/database/db'
import { formatINR } from '@/utils/format'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, Button, StatusBadge } from '@/components/ui/primitives'

export default function SubscriptionPlansPage() {
  const navigate = useNavigate()
  const plans = useLiveQuery(() => db.subscriptionPlans.toArray(), []) ?? []

  return (
    <div className="space-y-5">
      <PageHeader
        title="Subscription Plans Catalogue"
        description="Illustrative fictional pricing and membership terms for demonstration purposes. Purchased plan snapshots are preserved on enrollment."
        actions={
          <Button onClick={() => navigate('/subscriptions/enroll')}>
            <PlusCircle className="h-4 w-4" /> Enroll Student
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {plans.map((p) => (
          <Card key={p.id} className="flex flex-col">
            <CardHeader className="pb-3">
              <div>
                <CardTitle>{p.name}</CardTitle>
                <p className="text-xs font-mono text-[var(--text-muted)] mt-0.5">{p.ref} • {p.code}</p>
              </div>
              <StatusBadge status={p.status} />
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[28px] font-bold tabular-nums text-[var(--primary)]">{formatINR(p.pricePaise)}</span>
                  <span className="text-xs text-[var(--text-secondary)]">
                    / {p.durationValue} {p.durationUnit} (+{p.taxRatePercent}% demo tax)
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-2">{p.description}</p>

                <div className="mt-3 space-y-1.5 text-xs border-t border-[var(--border-color)] pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)] flex items-center gap-1"><Wallet className="h-3.5 w-3.5" /> Model</span>
                    <span className="font-medium capitalize">{p.model.replace('_', ' ')}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)]">Class Credits</span>
                    <span className="font-medium tabular-nums">{p.classCredits > 0 ? p.classCredits : p.model === 'unlimited' ? 'Unlimited Eligible' : 'Fixed Batch'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)] flex items-center gap-1"><RefreshCw className="h-3.5 w-3.5" /> Make-Up Allowance</span>
                    <span className="font-medium tabular-nums">{p.makeupAllowance}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)] flex items-center gap-1"><Snowflake className="h-3.5 w-3.5" /> Freeze Eligible</span>
                    <span className="font-medium">{p.freezeEligible ? `Yes (up to ${p.maxFreezeDays}d)` : 'No'}</span>
                  </div>
                  {p.familyLimit > 1 && (
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--text-muted)] flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Beneficiaries</span>
                      <span className="font-medium">Up to {p.familyLimit}</span>
                    </div>
                  )}
                </div>
              </div>

              <Button variant="outline" className="w-full" onClick={() => navigate(`/subscriptions/enroll?planId=${p.id}`)}>
                Select Plan for Enrollment
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
