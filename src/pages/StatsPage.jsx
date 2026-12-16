import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { BarChart3, ShieldAlert, CircleCheck, Clock3, Users, CheckCheck } from 'lucide-react'
import Card from '../components/Card.jsx'
import StatCard from '../components/StatCard.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Button from '../components/Button.jsx'
import { DashboardSkeleton } from '../components/Skeleton.jsx'
import { useApp } from '../context/AppContext.jsx'
import { HAZARD_TYPES, SEVERITY_META, hazardTrust } from '../utils/format.js'

export default function StatsPage() {
  const { hazards, loading } = useApp()

  const byType = useMemo(() => HAZARD_TYPES.map((t) => ({ name: t.label, count: hazards.filter((h) => h.type === t.id).length, color: t.color })).filter((d) => d.count > 0), [hazards])
  const bySeverity = useMemo(() => Object.entries(SEVERITY_META).map(([id, m]) => ({ name: m.label, value: hazards.filter((h) => h.severity === id).length, color: m.color })).filter((d) => d.value > 0), [hazards])
  const status = useMemo(() => {
    const active = hazards.filter((h) => hazardTrust(h).label !== 'Resolved').length
    return [{ name: 'Active', value: active, color: '#f43f5e' }, { name: 'Resolved', value: hazards.length - active, color: '#10b981' }]
  }, [hazards])

  const confirmations = hazards.reduce((sum, h) => sum + (h.confirmations || 0), 0)
  const reports = hazards.reduce((sum, h) => sum + (h.reports || 1), 0)
  const outdated = hazards.filter((h) => hazardTrust(h).label === 'Possibly outdated').length

  if (loading) return <DashboardSkeleton />

  if (!hazards.length) return (
    <EmptyState icon={BarChart3} title="No statistics yet" description="Report a hazard to start building community safety data."
      action={<Button to="/report">Report a hazard</Button>} />
  )

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Hazards tracked" value={hazards.length} icon={BarChart3} />
        <StatCard label="Active" value={status[0].value} icon={ShieldAlert} tone="rose" />
        <StatCard label="Resolved" value={status[1].value} icon={CircleCheck} tone="brand" />
        <StatCard label="Possibly outdated" value={outdated} icon={Clock3} tone="amber" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">Hazards by type</h3>
          <p className="mt-0.5 text-xs text-slate-400">What the community is reporting most</p>
          <div className="mt-5 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byType} margin={{ left: -20, right: 8, top: 4 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="rgba(148,163,184,.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip /><Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={38}>
                  {byType.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">By severity</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart><Pie data={bySeverity} dataKey="value" nameKey="name" innerRadius={50} outerRadius={78} paddingAngle={3} stroke="none">
                {bySeverity.map((d) => <Cell key={d.name} fill={d.color} />)}
              </Pie><Tooltip /><Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10 }} /></PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">Active vs resolved</h3>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart><Pie data={status} dataKey="value" nameKey="name" innerRadius={45} outerRadius={72} paddingAngle={4} stroke="none">
                {status.map((d) => <Cell key={d.name} fill={d.color} />)}
              </Pie><Tooltip /><Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10 }} /></PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">Community trust</h3>
          <p className="mt-0.5 text-xs text-slate-400">Verification makes alerts reliable</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <TrustStat icon={Users} label="Total reports" value={reports} />
            <TrustStat icon={CheckCheck} label="Confirmations" value={confirmations} />
            <TrustStat icon={CircleCheck} label="Verified reports" value={hazards.filter((h) => h.status === 'verified').length} />
            <TrustStat icon={Clock3} label="Possibly outdated" value={outdated} />
          </div>
        </Card>
      </div>
    </div>
  )
}

function TrustStat({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15"><Icon size={18} /></span>
      <div><p className="text-xl font-extrabold text-slate-900 dark:text-white">{value}</p><p className="text-[11px] text-slate-500">{label}</p></div>
    </div>
  )
}
