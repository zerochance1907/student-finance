import React, { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { Target, Calculator } from 'lucide-react'
import { Expense } from '../lib/expenses'
import { burnRate, currentMonthExpenses, potentialSavings, projectedBurnRate, totalSpent } from '../lib/analytics'

const fmt = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

interface BudgetSimulatorProps { expenses: Expense[] }

export const BudgetSimulator: React.FC<BudgetSimulatorProps> = ({ expenses }) => {
  const [monthlyIncome, setMonthlyIncome] = useState(20000)
  const [savingsGoal, setSavingsGoal] = useState(5000)
  const [scenarios, setScenarios] = useState<any[]>([])

  const currentMonthTotal = totalSpent(currentMonthExpenses(expenses))
  const currentBurnRate = burnRate(expenses)

  useEffect(() => {
    setScenarios([0,10,20,30].map(pct => {
      const reduced = currentMonthTotal * (1 - pct/100)
      const savings = monthlyIncome - reduced
      return {
        name: pct === 0 ? 'Current' : `-${pct}%`,
        expenses: reduced, savings,
        monthsToGoal: savings > 0 ? savingsGoal / savings : Infinity,
        burnRate: projectedBurnRate(expenses, pct/100),
        potSavings: potentialSavings(expenses, pct, monthlyIncome),
      }
    }))
  }, [monthlyIncome, savingsGoal, expenses])

  const projection = Array.from({ length: 12 }, (_, i) => ({
    month: `M${i+1}`,
    current: Math.max(0, (monthlyIncome - currentMonthTotal) * (i+1)),
    reduced10: Math.max(0, (monthlyIncome - currentMonthTotal*0.9) * (i+1)),
    reduced20: Math.max(0, (monthlyIncome - currentMonthTotal*0.8) * (i+1)),
  }))

  const tooltipStyle = { background: '#1e293b', border: 'none', borderRadius: 10, color: '#fff', fontSize: 12 }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="rounded-2xl p-8" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="rounded-full p-2" style={{ background: 'rgba(139,92,246,0.2)' }}>
            <Target className="h-6 w-6 text-purple-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Budget Simulator</h2>
            <p className="text-gray-500 text-sm">See how spending cuts affect your savings — real data</p>
          </div>
        </div>

        {/* Current stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Current Spending', value: fmt(currentMonthTotal), color: '#EF4444', bg: 'rgba(239,68,68,0.1)' },
            { label: 'Burn Rate', value: `${fmt(currentBurnRate)}/day`, color: '#A78BFA', bg: 'rgba(139,92,246,0.1)' },
            { label: 'Current Savings', value: fmt(Math.max(0, monthlyIncome - currentMonthTotal)), color: '#10B981', bg: 'rgba(16,185,129,0.1)' },
            { label: 'Savings Goal', value: fmt(savingsGoal), color: '#FBBF24', bg: 'rgba(245,158,11,0.1)' },
          ].map(s => (
            <div key={s.label} className="rounded-xl p-4 text-center" style={{ background: s.bg }}>
              <p className="text-xs mb-1" style={{ color: s.color }}>{s.label}</p>
              <p className="font-bold text-sm" style={{ color: s.color }}>{s.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <label className="block text-sm text-gray-400 mb-2">Monthly Income (₹)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">₹</span>
              <input type="number" value={monthlyIncome} onChange={e => setMonthlyIncome(Math.max(0, Number(e.target.value)))}
                className="w-full pl-8 pr-4 py-3 rounded-xl text-white"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', outline: 'none' }} />
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">Savings Goal (₹)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">₹</span>
              <input type="number" value={savingsGoal} onChange={e => setSavingsGoal(Math.max(0, Number(e.target.value)))}
                className="w-full pl-8 pr-4 py-3 rounded-xl text-white"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', outline: 'none' }} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="text-sm font-semibold text-gray-400 mb-4">Reduction Scenarios</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={scenarios}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#4b5563" tick={{ fontSize: 11 }} />
                <YAxis stroke="#4b5563" tick={{ fontSize: 11 }} tickFormatter={v => `₹${v}`} />
                <Tooltip formatter={(v: any, name: string) => [`₹${Number(v).toFixed(2)}`, name === 'expenses' ? 'Expenses' : 'Savings']} contentStyle={tooltipStyle} />
                <Bar dataKey="expenses" fill="#EF4444" radius={[4,4,0,0]} name="expenses" />
                <Bar dataKey="savings" fill="#10B981" radius={[4,4,0,0]} name="savings" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-400 mb-4">Savings Projection (12 Months)</h3>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={projection}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" stroke="#4b5563" tick={{ fontSize: 11 }} />
                <YAxis stroke="#4b5563" tick={{ fontSize: 11 }} tickFormatter={v => `₹${v}`} />
                <Tooltip formatter={(v: any) => [`₹${Number(v).toFixed(2)}`, 'Savings']} contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="current" stroke="#6B7280" strokeWidth={2} name="Current" dot={false} />
                <Line type="monotone" dataKey="reduced10" stroke="#3B82F6" strokeWidth={2} name="-10%" dot={false} />
                <Line type="monotone" dataKey="reduced20" stroke="#10B981" strokeWidth={2} name="-20%" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Scenario cards */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {scenarios.map(s => (
            <div key={s.name} className="rounded-xl p-4 text-center hover:scale-105 transition-transform"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <h4 className="font-semibold text-sm text-gray-400">{s.name}</h4>
              <p className="text-xl font-bold text-purple-400 mt-2">{fmt(Math.max(0,s.savings))}/mo</p>
              <p className="text-xs text-gray-500 mt-1">{fmt(s.burnRate)}/day</p>
              <p className="text-xs text-gray-600 mt-1">
                {isFinite(s.monthsToGoal) && s.monthsToGoal > 0 ? `Goal in ${s.monthsToGoal.toFixed(1)}mo` : s.savings <= 0 ? 'Over budget' : '✓ Goal met'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Tips */}
      <div className="rounded-2xl p-6" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center gap-2 mb-4">
          <Calculator className="h-5 w-5 text-blue-400" />
          <h3 className="font-semibold text-sm">Savings Tips</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { emoji: '🍱', title: 'Cut Food Costs', text: 'Cook at home and meal prep — save 20–30% on dining.', color: 'rgba(59,130,246,0.1)', border: 'rgba(59,130,246,0.2)', tc: '#93C5FD' },
            { emoji: '🚌', title: 'Smart Transport', text: 'Public transit, bikes or walking over ride-sharing.', color: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.2)', tc: '#6EE7B7' },
            { emoji: '🎓', title: 'Student Discounts', text: 'Always ask for student pricing on everything.', color: 'rgba(139,92,246,0.1)', border: 'rgba(139,92,246,0.2)', tc: '#C4B5FD' },
            { emoji: '☕', title: 'Track Small Buys', text: 'Daily chai & snacks add up fast — log everything.', color: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)', tc: '#FCD34D' },
          ].map(t => (
            <div key={t.title} className="p-4 rounded-xl" style={{ background: t.color, border: `1px solid ${t.border}` }}>
              <h4 className="font-semibold text-sm flex items-center gap-2" style={{ color: t.tc }}>{t.emoji} {t.title}</h4>
              <p className="text-xs text-gray-400 mt-1">{t.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
