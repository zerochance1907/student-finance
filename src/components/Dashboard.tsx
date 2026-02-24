import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { fetchExpenses, deleteExpense, Expense } from '../lib/expenses'
import { fetchIncome, deleteIncome, insertIncome, fetchSavingsGoal, upsertSavingsGoal, currentMonthKey, Income, fetchSavingsDeposits, insertSavingsDeposit, deleteSavingsDeposit, SavingsDeposit } from '../lib/budget'
import { burnRate, currentMonthExpenses, essentialRatio, financialPersonality, totalSpent } from '../lib/analytics'
import { PieChart, Pie, Cell, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, XAxis, YAxis } from 'recharts'
import { TrendingDown, TrendingUp, Target, Users, Plus, LogOut, Trash2, AlertTriangle, PiggyBank, ArrowDownCircle, ArrowUpCircle, Star, Wallet } from 'lucide-react'
import { ExpenseForm } from './ExpenseForm'
import { BudgetSimulator } from './BudgetSimulator'
import { ExpenseSplitter } from './ExpenseSplitter'

const COLORS = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#6B7280']
const fmt = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// ── Meme engine ───────────────────────────────────────────────
const MEMES: Record<string, { emoji: string; text: string }[]> = {
  dining: [
    { emoji: '🍽️', text: "Bro… your mess is literally still open. What is this ₹500 doing at a restaurant?" },
    { emoji: '😭', text: "₹500 on food?? That's 3 months of Maggi. Think about it." },
    { emoji: '🐄', text: "You know the canteen exists right? Like it's RIGHT THERE." },
    { emoji: '🧑‍🍳', text: "Gordon Ramsay called. He said your mess food is actually better than whatever you ordered." },
  ],
  shopping: [
    { emoji: '🛍️', text: "Another purchase? Your wardrobe called — it's at full capacity bro." },
    { emoji: '💸', text: "Bhai ye sab kahan jayega? You already have 3 of the same thing." },
    { emoji: '🤡', text: "Treating yourself again? Your bank account is crying in the corner." },
  ],
  entertainment: [
    { emoji: '🎮', text: "Bro put the controller down and open your notes. Exams exist." },
    { emoji: '🎬', text: "Another OTT sub?? You don't even finish the shows lmao." },
  ],
  transport: [
    { emoji: '🚗', text: "Ola again?? Bro legs are free. The auto uncle misses you." },
    { emoji: '🛵', text: "Your transport spend is giving 'too lazy to walk 500m' energy." },
  ],
  goalAchieved: [
    { emoji: '😸', text: "THE CAT IS GIVING YOU A THUMBS UP!! Savings goal SMASHED!! 🎉" },
    { emoji: '🐱', text: "Cat thumbs up UNLOCKED!! You actually did it bestie!!" },
    { emoji: '😹', text: "This cat cannot believe you saved this much. ABSOLUTE LEGEND." },
  ],
  highSpend: [
    { emoji: '💀', text: "Bro your wallet is on life support. Please." },
    { emoji: '🏧', text: "The ATM is filing a restraining order against you." },
  ],
  savedMoney: [
    { emoji: '🧠', text: "Ooh look at you putting money aside! Big brain energy." },
    { emoji: '💪', text: "SIP karte raho! Warren Buffet started somewhere too." },
    { emoji: '🐷', text: "Piggy bank is happy today. Keep going!" },
  ],
}

const getExpenseMeme = (expenses: Expense[]) => {
  const recent = expenses.slice(0, 8)
  const dine = recent.filter(e => e.category === 'Food & Dining').reduce((s, e) => s + e.amount, 0)
  const shop = recent.filter(e => e.category === 'Shopping').reduce((s, e) => s + e.amount, 0)
  const ent = recent.filter(e => e.category === 'Entertainment').reduce((s, e) => s + e.amount, 0)
  const trn = recent.filter(e => e.category === 'Transportation').reduce((s, e) => s + e.amount, 0)
  if (dine > 500) return MEMES.dining[Math.floor(Math.random() * MEMES.dining.length)]
  if (shop > 1000) return MEMES.shopping[Math.floor(Math.random() * MEMES.shopping.length)]
  if (ent > 500) return MEMES.entertainment[Math.floor(Math.random() * MEMES.entertainment.length)]
  if (trn > 400) return MEMES.transport[Math.floor(Math.random() * MEMES.transport.length)]
  return null
}

// ── Meme toast ────────────────────────────────────────────────
const MemeToast: React.FC<{ meme: { emoji: string; text: string } | null; onClose: () => void }> = ({ meme, onClose }) => {
  useEffect(() => {
    if (!meme) return
    const t = setTimeout(onClose, 5500)
    return () => clearTimeout(t)
  }, [meme, onClose])
  if (!meme) return null
  return (
    <div className="fixed bottom-6 z-50" style={{ left: '50%', transform: 'translateX(-50%)', maxWidth: 420, width: '90vw', animation: 'toastIn 0.4s cubic-bezier(0.175,0.885,0.32,1.275)' }}>
      <div className="rounded-2xl p-5 flex items-center gap-4" style={{ background: 'rgba(15,23,42,0.97)', border: '1px solid rgba(255,255,255,0.15)', backdropFilter: 'blur(20px)', boxShadow: '0 24px 48px rgba(0,0,0,0.6)' }}>
        <span className="text-4xl flex-shrink-0">{meme.emoji}</span>
        <p className="text-white text-sm font-medium leading-relaxed flex-1">{meme.text}</p>
        <button onClick={onClose} className="text-gray-500 hover:text-white flex-shrink-0 text-lg leading-none">✕</button>
      </div>
    </div>
  )
}

// ── Animated number ───────────────────────────────────────────
const AnimatedNumber: React.FC<{ value: number }> = ({ value }) => {
  const [display, setDisplay] = useState(0)
  const ref = useRef(value)
  useEffect(() => {
    const start = ref.current; const diff = value - start; const steps = 30; let i = 0
    const timer = setInterval(() => { i++; setDisplay(start + diff * (i / steps)); if (i >= steps) { setDisplay(value); clearInterval(timer) } }, 16)
    ref.current = value; return () => clearInterval(timer)
  }, [value])
  return <span>₹{display.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
}

// ── Confetti ──────────────────────────────────────────────────
const Confetti: React.FC<{ active: boolean }> = ({ active }) => {
  if (!active) return null
  const pieces = Array.from({ length: 50 }, (_, i) => ({
    id: i, color: ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#FCD34D'][i % 7],
    left: Math.random() * 100, delay: Math.random() * 0.8, size: Math.random() * 12 + 5,
  }))
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map(p => <div key={p.id} style={{ position:'absolute', left:`${p.left}%`, top:'-20px', width:p.size, height:p.size, background:p.color, borderRadius: p.id % 3 === 0 ? '50%' : 2, animation:`confettiFall 2s ease-in forwards`, animationDelay:`${p.delay}s` }} />)}
    </div>
  )
}

// ── Modal ─────────────────────────────────────────────────────
const Modal: React.FC<{ onClose: () => void; children: React.ReactNode }> = ({ onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="w-full max-w-md rounded-2xl p-8" style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 32px 64px rgba(0,0,0,0.5)', animation: 'modalIn 0.3s ease' }}>
      {children}
    </div>
  </div>
)

// ── Metric card ───────────────────────────────────────────────
const MetricCard: React.FC<{ label: string; value: number; icon: any; color: string; bg: string }> = ({ label, value, icon: Icon, color, bg }) => (
  <div className="rounded-2xl p-5 transition-all hover:scale-105 cursor-default" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
    <div className="flex items-center justify-between mb-3">
      <p className="text-xs text-gray-500">{label}</p>
      <div className="rounded-lg p-2" style={{ background: bg }}><Icon className="h-4 w-4" style={{ color }} /></div>
    </div>
    <p className="text-xl font-bold" style={{ color }}><AnimatedNumber value={value} /></p>
  </div>
)

// ── Main Dashboard ────────────────────────────────────────────
export const Dashboard: React.FC = () => {
  const { user, signOut } = useAuth()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [incomeList, setIncomeList] = useState<Income[]>([])
  const [savingsDeposits, setSavingsDeposits] = useState<SavingsDeposit[]>([])
  const [savingsGoal, setSavingsGoal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confetti, setConfetti] = useState(false)
  const [meme, setMeme] = useState<{ emoji: string; text: string } | null>(null)
  const prevSaved = useRef(0)

  // Income modal
  const [showIncomeModal, setShowIncomeModal] = useState(false)
  const [incomeForm, setIncomeForm] = useState({ amount: '', source: 'Salary', description: '', date: new Date().toISOString().split('T')[0] })
  const [incomeSaving, setIncomeSaving] = useState(false)

  // Goal modal
  const [showGoalModal, setShowGoalModal] = useState(false)
  const [goalInput, setGoalInput] = useState('')
  const [goalSaving, setGoalSaving] = useState(false)

  // Add savings modal
  const [showSavingsModal, setShowSavingsModal] = useState(false)
  const [savingsForm, setSavingsForm] = useState({ amount: '', note: '', date: new Date().toISOString().split('T')[0] })
  const [savingsSaving, setSavingsSaving] = useState(false)

  const month = currentMonthKey()

  const loadAll = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const [exp, inc, goal, deps] = await Promise.all([
        fetchExpenses(), fetchIncome(), fetchSavingsGoal(month), fetchSavingsDeposits()
      ])
      setExpenses(exp); setIncomeList(inc); setSavingsGoal(goal?.goal_amount ?? 0); setSavingsDeposits(deps)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }, [month])

  useEffect(() => { loadAll() }, [loadAll])

  // Derived
  const monthly = currentMonthExpenses(expenses)
  const monthlyTotal = totalSpent(monthly)
  const dailyBurnRate = burnRate(expenses)
  const { essential, nonEssential } = essentialRatio(expenses)
  const personality = financialPersonality(expenses)
  const currentMonthIncome = incomeList.filter(i => i.date.startsWith(month)).reduce((s, i) => s + i.amount, 0)
  const totalIncome = incomeList.reduce((s, i) => s + i.amount, 0)
  // Savings = money manually deposited this month
  const totalSavedThisMonth = savingsDeposits.filter(d => d.date.startsWith(month)).reduce((s, d) => s + d.amount, 0)
  const totalSavedAllTime = savingsDeposits.reduce((s, d) => s + d.amount, 0)
  const goalPct = savingsGoal > 0 ? Math.min((totalSavedThisMonth / savingsGoal) * 100, 100) : 0
  const goalAchieved = savingsGoal > 0 && totalSavedThisMonth >= savingsGoal
  const spentPct = currentMonthIncome > 0 ? Math.min((monthlyTotal / currentMonthIncome) * 100, 100) : 0

  // Celebrate ONLY when savings crosses goal threshold for first time
  useEffect(() => {
    if (goalAchieved && prevSaved.current < savingsGoal && savingsGoal > 0) {
      setConfetti(true)
      setTimeout(() => setConfetti(false), 3000)
      setMeme(MEMES.goalAchieved[Math.floor(Math.random() * MEMES.goalAchieved.length)])
    }
    prevSaved.current = totalSavedThisMonth
  }, [totalSavedThisMonth, goalAchieved, savingsGoal])

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    try { await deleteExpense(id); setExpenses(p => p.filter(e => e.id !== id)) }
    catch (e: any) { setError(e.message) } finally { setDeletingId(null) }
  }
  const handleDeleteIncome = async (id: string) => {
    setDeletingId(id)
    try { await deleteIncome(id); setIncomeList(p => p.filter(i => i.id !== id)) }
    catch (e: any) { setError(e.message) } finally { setDeletingId(null) }
  }
  const handleDeleteSavings = async (id: string) => {
    setDeletingId(id)
    try { await deleteSavingsDeposit(id); setSavingsDeposits(p => p.filter(d => d.id !== id)) }
    catch (e: any) { setError(e.message) } finally { setDeletingId(null) }
  }

  const handleSaveGoal = async () => {
    setGoalSaving(true)
    try {
      const saved = await upsertSavingsGoal(month, Number(goalInput))
      setSavingsGoal(saved.goal_amount); setShowGoalModal(false); setGoalInput('')
    } catch (e: any) { setError(e.message) } finally { setGoalSaving(false) }
  }

  const handleAddIncome = async () => {
    setIncomeSaving(true)
    try {
      const saved = await insertIncome({ amount: Number(incomeForm.amount), source: incomeForm.source, description: incomeForm.description, date: incomeForm.date })
      setIncomeList(p => [saved, ...p]); setShowIncomeModal(false)
      setIncomeForm({ amount: '', source: 'Salary', description: '', date: new Date().toISOString().split('T')[0] })
    } catch (e: any) { setError(e.message) } finally { setIncomeSaving(false) }
  }

  const handleAddSavings = async () => {
    setSavingsSaving(true)
    try {
      const saved = await insertSavingsDeposit({ amount: Number(savingsForm.amount), note: savingsForm.note || 'Saved', date: savingsForm.date })
      setSavingsDeposits(p => [saved, ...p])
      setShowSavingsModal(false)
      setSavingsForm({ amount: '', note: '', date: new Date().toISOString().split('T')[0] })
      // Show a saved-money meme (not goal celebration unless goal hit)
      if (!goalAchieved) {
        const m = MEMES.savedMoney[Math.floor(Math.random() * MEMES.savedMoney.length)]
        setTimeout(() => setMeme(m), 400)
      }
    } catch (e: any) { setError(e.message) } finally { setSavingsSaving(false) }
  }

  const handleExpenseAdded = () => {
    loadAll()
    setTimeout(() => {
      const m = getExpenseMeme(expenses)
      if (m) setMeme(m)
    }, 800)
  }

  const getCategoryData = () => {
    const cats: Record<string, number> = {}
    expenses.forEach(e => { cats[e.category] = (cats[e.category] ?? 0) + e.amount })
    return Object.entries(cats).map(([name, value]) => ({ name, value }))
  }
  const getMonthlyTrend = () => {
    const mos = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    const yr = new Date().getFullYear()
    return mos.map((m, idx) => ({
      month: m,
      expenses: expenses.filter(e => { const d = new Date(e.date); return d.getMonth()===idx&&d.getFullYear()===yr }).reduce((s,e)=>s+e.amount,0),
      income: incomeList.filter(i => { const d = new Date(i.date); return d.getMonth()===idx&&d.getFullYear()===yr }).reduce((s,i)=>s+i.amount,0),
      saved: savingsDeposits.filter(d => { const dt = new Date(d.date); return dt.getMonth()===idx&&dt.getFullYear()===yr }).reduce((s,d)=>s+d.amount,0),
    }))
  }

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
    { id: 'add-expense', label: 'Add Expense', icon: Plus },
    { id: 'income', label: 'Income', icon: ArrowDownCircle },
    { id: 'simulator', label: 'Simulator', icon: Target },
    { id: 'split', label: 'Split', icon: Users },
  ]

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '12px 16px', borderRadius: 12, fontSize: 14,
    background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)',
    color: '#fff', outline: 'none', boxSizing: 'border-box',
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <div className="relative w-20 h-20 mx-auto mb-4">
          <div className="absolute inset-0 rounded-full animate-ping" style={{ border: '4px solid rgba(201,169,110,0.2)' }} />
          <div className="absolute inset-2 rounded-full animate-spin" style={{ border: '4px solid transparent', borderTopColor: '#C9A96E' }} />
          <div className="absolute inset-0 flex items-center justify-center text-2xl font-bold" style={{ color: '#DAA520' }}>₹</div>
        </div>
        <p style={{ color: 'rgba(201,169,110,0.6)', fontSize: 13, letterSpacing: '0.05em' }} className="animate-pulse">Loading your finances…</p>
        <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: 11, marginTop: 4, letterSpacing: '0.1em' }}>BROKE2BOUGIE</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Confetti active={confetti} />
      <MemeToast meme={meme} onClose={() => setMeme(null)} />

      <style>{`
        @keyframes confettiFall { to { transform: translateY(110vh) rotate(720deg); opacity: 0; } }
        @keyframes toastIn { from { transform: translateX(-50%) translateY(80px); opacity: 0; } to { transform: translateX(-50%) translateY(0); opacity: 1; } }
        @keyframes modalIn { from { transform: scale(0.95) translateY(10px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .animate-fadeIn { animation: fadeIn 0.25s ease; }
      `}</style>

      {/* NAV */}
      <nav className="sticky top-0 z-40" style={{ background: 'rgba(5,8,22,0.97)', backdropFilter: 'blur(16px)', borderBottom: '1px solid rgba(201,169,110,0.12)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2.5">
              {/* Gold ring logo */}
              <div style={{
                width: 36, height: 36, borderRadius: '50%',
                background: 'linear-gradient(135deg,#1e3a5f,#0f172a)',
                border: '1.5px solid rgba(201,169,110,0.55)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 0 14px rgba(201,169,110,0.2)',
              }}>
                <TrendingUp className="h-4 w-4" style={{ color: '#C9A96E' }} />
              </div>
              <span style={{
                fontWeight: 800, fontSize: 16, letterSpacing: '0.08em',
                background: 'linear-gradient(90deg,#E8C49A,#C9A96E,#DAA520)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              }}>BROKE2BOUGIE</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Save Money */}
              <button onClick={() => setShowSavingsModal(true)}
                title="Save Money 🐷"
                className="flex items-center gap-1.5 rounded-lg font-semibold transition-all hover:scale-105"
                style={{ background: 'rgba(245,158,11,0.15)', color: '#FBBF24', border: '1px solid rgba(245,158,11,0.25)', padding: '8px 10px' }}>
                <PiggyBank className="h-4 w-4 flex-shrink-0" />
                <span className="hidden sm:inline text-xs">Save Money 🐷</span>
              </button>
              {/* Add Income */}
              <button onClick={() => setShowIncomeModal(true)}
                title="Add Income"
                className="flex items-center gap-1.5 rounded-lg font-semibold transition-all hover:scale-105"
                style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', border: '1px solid rgba(16,185,129,0.25)', padding: '8px 10px' }}>
                <Plus className="h-4 w-4 flex-shrink-0" />
                <span className="hidden sm:inline text-xs">Add Income</span>
              </button>
              {/* Set Goal */}
              <button onClick={() => { setGoalInput(String(savingsGoal)); setShowGoalModal(true) }}
                title={savingsGoal > 0 ? 'Edit Goal' : 'Set Goal 🎯'}
                className="flex items-center gap-1.5 rounded-lg font-semibold transition-all hover:scale-105"
                style={{ background: 'rgba(139,92,246,0.15)', color: '#A78BFA', border: '1px solid rgba(139,92,246,0.25)', padding: '8px 10px' }}>
                <Target className="h-4 w-4 flex-shrink-0" />
                <span className="hidden sm:inline text-xs">{savingsGoal > 0 ? 'Edit Goal' : 'Set Goal 🎯'}</span>
              </button>
              {/* Divider + username — desktop only */}
              <span className="text-gray-600 text-xs hidden sm:block px-1">|</span>
              <span className="text-gray-400 text-xs hidden sm:block">{user?.email?.split('@')[0]}</span>
              {/* Logout */}
              <button onClick={signOut} title="Sign Out" className="p-2 text-gray-600 hover:text-white transition-colors rounded-lg hover:bg-white/5">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {error && (
          <div className="mb-4 p-4 rounded-xl flex justify-between" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
            <span className="text-red-400 text-sm">{error}</span>
            <button onClick={() => setError(null)} className="text-red-400">✕</button>
          </div>
        )}

        {/* TABS */}
        <div className="flex flex-wrap gap-2 mb-6">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all hover:scale-105"
              style={activeTab === tab.id
                ? { background: 'linear-gradient(135deg,#B8860B,#DAA520)', color: '#0f172a', fontWeight: 700, boxShadow: '0 4px 16px rgba(201,169,110,0.3)' }
                : { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.45)', border: '1px solid rgba(201,169,110,0.1)' }}>
              <tab.icon className="h-4 w-4" />{tab.label}
            </button>
          ))}
        </div>

        {/* DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6 animate-fadeIn">

            {/* Savings goal card — the main star */}
            <div className="rounded-2xl p-6" style={{
              background: goalAchieved ? 'rgba(16,185,129,0.1)' : savingsGoal > 0 ? 'rgba(245,158,11,0.06)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${goalAchieved ? 'rgba(16,185,129,0.3)' : savingsGoal > 0 ? 'rgba(245,158,11,0.25)' : 'rgba(255,255,255,0.08)'}`,
            }}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <PiggyBank className="h-5 w-5" style={{ color: goalAchieved ? '#10B981' : '#FBBF24' }} />
                  Savings — {new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}
                </h3>
                <div className="flex items-center gap-2">
                  {goalAchieved && <span className="flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full animate-bounce" style={{ background: 'rgba(16,185,129,0.2)', color: '#10B981' }}><Star className="h-3 w-3" /> 😸 Goal Smashed!!</span>}
                  <button onClick={() => setShowSavingsModal(true)} className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all hover:scale-105"
                    style={{ background: 'rgba(245,158,11,0.15)', color: '#FBBF24', border: '1px solid rgba(245,158,11,0.25)' }}>
                    <Plus className="h-3 w-3" /> Add to Savings
                  </button>
                </div>
              </div>

              <div className="flex items-end justify-between mb-4">
                <div>
                  <p className="text-4xl font-bold" style={{ color: goalAchieved ? '#10B981' : '#FBBF24' }}>
                    {fmt(totalSavedThisMonth)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {savingsGoal > 0 ? `saved of ${fmt(savingsGoal)} goal` : 'saved this month — set a goal to track progress!'}
                  </p>
                </div>
                {savingsGoal > 0 && (
                  <div className="text-right">
                    <p className="text-2xl font-bold" style={{ color: goalAchieved ? '#10B981' : '#FBBF24' }}>{goalPct.toFixed(0)}%</p>
                    <p className="text-xs text-gray-500">{goalAchieved ? '✓ complete!' : `${fmt(Math.max(savingsGoal - totalSavedThisMonth, 0))} to go`}</p>
                  </div>
                )}
              </div>

              {savingsGoal > 0 && (
                <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 99, height: 12, overflow: 'hidden' }}>
                  <div style={{ width: `${goalPct}%`, height: '100%', borderRadius: 99, transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1)', background: goalAchieved ? 'linear-gradient(90deg,#10B981,#34D399)' : 'linear-gradient(90deg,#F59E0B,#FCD34D)' }} />
                </div>
              )}

              {/* Recent savings deposits */}
              {savingsDeposits.filter(d => d.date.startsWith(month)).length > 0 && (
                <div className="mt-4 space-y-2">
                  {savingsDeposits.filter(d => d.date.startsWith(month)).map(d => (
                    <div key={d.id} className="flex items-center justify-between text-sm group">
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-400 font-semibold">+{fmt(d.amount)}</span>
                        <span className="text-gray-500">{d.note}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600 text-xs">{new Date(d.date).toLocaleDateString('en-IN')}</span>
                        <button onClick={() => handleDeleteSavings(d.id)} disabled={deletingId === d.id}
                          className="text-gray-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {savingsDeposits.filter(d => d.date.startsWith(month)).length === 0 && (
                <p className="text-xs text-gray-600 mt-3">No savings added yet this month — hit "Add to Savings" to start! 💪</p>
              )}
            </div>

            {/* Income vs spending bar */}
            {currentMonthIncome > 0 && (
              <div className="rounded-2xl p-6" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-sm flex items-center gap-2"><Wallet className="h-4 w-4 text-blue-400" /> Monthly Spending</h3>
                  <span className="text-xs text-gray-500">{new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span style={{ color: 'rgba(255,255,255,0.55)' }}>Spent: {fmt(monthlyTotal)}</span>
                  <span style={{ color: 'rgba(255,255,255,0.55)' }}>Income: {fmt(currentMonthIncome)}</span>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 99, height: 10, overflow: 'hidden' }}>
                  <div style={{ width: `${spentPct}%`, height: '100%', borderRadius: 99, transition: 'width 0.8s ease', background: spentPct >= 100 ? '#EF4444' : spentPct >= 80 ? '#F59E0B' : '#3B82F6' }} />
                </div>
                <div className="flex justify-between text-xs mt-2">
                  <span style={{ color: spentPct >= 100 ? '#EF4444' : spentPct >= 80 ? '#F59E0B' : '#60A5FA' }}>{spentPct.toFixed(1)}% of income spent</span>
                  <span style={{ color: currentMonthIncome - monthlyTotal >= 0 ? '#10B981' : '#EF4444' }}>
                    {currentMonthIncome - monthlyTotal >= 0 ? `${fmt(currentMonthIncome - monthlyTotal)} remaining` : `${fmt(Math.abs(currentMonthIncome - monthlyTotal))} over!`}
                  </span>
                </div>
              </div>
            )}

            {/* Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard label="This Month Spent" value={monthlyTotal} icon={ArrowUpCircle} color="#EF4444" bg="rgba(239,68,68,0.1)" />
              <MetricCard label="This Month Income" value={currentMonthIncome} icon={ArrowDownCircle} color="#10B981" bg="rgba(16,185,129,0.1)" />
              <MetricCard label="Daily Burn Rate" value={dailyBurnRate} icon={TrendingDown} color="#A78BFA" bg="rgba(139,92,246,0.1)" />
              <MetricCard label="Total Saved Ever" value={totalSavedAllTime} icon={PiggyBank} color="#FBBF24" bg="rgba(245,158,11,0.1)" />
            </div>

            {/* Personality */}
            <div className="rounded-2xl p-6" style={{ background: 'linear-gradient(135deg,rgba(59,130,246,0.15),rgba(16,185,129,0.15))', border: '1px solid rgba(59,130,246,0.2)' }}>
              <div className="flex items-center gap-4 flex-wrap">
                <span className="text-5xl" style={{ filter: 'drop-shadow(0 0 12px rgba(59,130,246,0.5))' }}>{personality.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-blue-300 text-xs font-semibold uppercase tracking-wider mb-1">Financial Personality</p>
                  <p className="text-2xl font-bold">{personality.label}</p>
                  <p className="text-gray-400 text-sm mt-1">{personality.description}</p>
                </div>
                <div className="text-right">
                  <p className="text-gray-400 text-xs mb-1">Essential</p>
                  <p className="text-3xl font-bold text-blue-300">{essential}%</p>
                  <p className="text-gray-500 text-xs">Non-essential: {nonEssential}%</p>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl p-6" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <h3 className="font-semibold mb-4 text-sm">Expenses by Category</h3>
                {getCategoryData().length === 0
                  ? <div className="h-64 flex flex-col items-center justify-center text-gray-600 gap-2"><span className="text-4xl">📊</span><p className="text-sm">No expenses yet</p></div>
                  : <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie data={getCategoryData()} cx="50%" cy="50%" innerRadius={55} outerRadius={95} paddingAngle={4} dataKey="value">
                          {getCategoryData().map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: any, _: any, props: any) => [`₹${Number(v).toFixed(2)}`, props.payload.name]} contentStyle={{ background: 'rgba(15,23,42,0.97)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, color: '#fff', fontSize: 13, padding: '10px 14px' }} itemStyle={{ color: '#fff', fontWeight: 600 }} labelFormatter={() => ''} />
                      </PieChart>
                    </ResponsiveContainer>
                }
              </div>
              <div className="rounded-2xl p-6" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <h3 className="font-semibold mb-4 text-sm">Income vs Expenses vs Savings</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={getMonthlyTrend()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="month" stroke="#4b5563" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#4b5563" tick={{ fontSize: 10 }} tickFormatter={v => `₹${v}`} />
                    <Tooltip formatter={(v: any, name: string) => [`₹${Number(v).toFixed(2)}`, name]} contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 10, color: '#fff', fontSize: 12 }} />
                    <Line type="monotone" dataKey="income" stroke="#10B981" strokeWidth={2.5} name="Income" dot={false} />
                    <Line type="monotone" dataKey="expenses" stroke="#EF4444" strokeWidth={2.5} name="Expenses" dot={false} />
                    <Line type="monotone" dataKey="saved" stroke="#FBBF24" strokeWidth={2.5} name="Saved" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Expenses table */}
            <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div className="px-6 py-4 flex justify-between items-center" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <h3 className="font-semibold text-sm">Recent Expenses</h3>
                <span className="text-xs text-gray-500">{expenses.length} total</span>
              </div>
              {expenses.length === 0
                ? <div className="p-12 text-center text-gray-600 flex flex-col items-center gap-3"><span className="text-5xl">💸</span><p className="text-sm">No expenses yet!</p></div>
                : <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead><tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        {['Description','Category','Amount','Date',''].map(h => <th key={h} className="px-6 py-3 text-left text-xs text-gray-500 uppercase tracking-wider font-medium">{h}</th>)}
                      </tr></thead>
                      <tbody>
                        {expenses.slice(0,15).map(e => (
                          <tr key={e.id} className="transition-colors hover:bg-white/5 group" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                            <td className="px-6 py-4 text-sm">{e.description}</td>
                            <td className="px-6 py-4"><span className="px-2 py-1 rounded-full text-xs font-medium" style={{ background: 'rgba(59,130,246,0.15)', color: '#60A5FA' }}>{e.category}</span></td>
                            <td className="px-6 py-4 text-sm font-bold text-red-400">{fmt(e.amount)}</td>
                            <td className="px-6 py-4 text-sm text-gray-500">{new Date(e.date).toLocaleDateString('en-IN')}</td>
                            <td className="px-6 py-4"><button onClick={() => handleDelete(e.id)} disabled={deletingId === e.id} className="text-gray-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"><Trash2 className="h-4 w-4" /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
              }
            </div>
          </div>
        )}

        {/* INCOME TAB */}
        {activeTab === 'income' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { label: 'Total Income (All Time)', value: totalIncome, color: '#10B981' },
                { label: 'This Month Income', value: currentMonthIncome, color: '#3B82F6' },
                { label: 'Total Saved This Month', value: totalSavedThisMonth, color: '#FBBF24' },
              ].map(c => (
                <div key={c.label} className="rounded-2xl p-6 hover:scale-105 transition-transform" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <p className="text-xs text-gray-500 mb-2">{c.label}</p>
                  <p className="text-2xl font-bold" style={{ color: c.color }}>{fmt(c.value)}</p>
                </div>
              ))}
            </div>
            <button onClick={() => setShowIncomeModal(true)} className="flex items-center gap-2 px-5 py-3 rounded-xl font-medium text-sm transition-all hover:scale-105" style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', border: '1px solid rgba(16,185,129,0.2)' }}>
              <Plus className="h-4 w-4" /> Record Income
            </button>
            <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div className="px-6 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}><h3 className="font-semibold text-sm">Income Transactions</h3></div>
              {incomeList.length === 0
                ? <div className="p-12 text-center text-gray-600 flex flex-col items-center gap-3"><span className="text-5xl">💰</span><p className="text-sm">No income recorded yet</p></div>
                : <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead><tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        {['Description','Source','Amount','Date',''].map(h => <th key={h} className="px-6 py-3 text-left text-xs text-gray-500 uppercase tracking-wider">{h}</th>)}
                      </tr></thead>
                      <tbody>
                        {incomeList.map(i => (
                          <tr key={i.id} className="hover:bg-white/5 transition-colors group" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                            <td className="px-6 py-4 text-sm">{i.description}</td>
                            <td className="px-6 py-4"><span className="px-2 py-1 rounded-full text-xs font-medium" style={{ background: 'rgba(16,185,129,0.15)', color: '#34D399' }}>{i.source}</span></td>
                            <td className="px-6 py-4 text-sm font-bold text-emerald-400">{fmt(i.amount)}</td>
                            <td className="px-6 py-4 text-sm text-gray-500">{new Date(i.date).toLocaleDateString('en-IN')}</td>
                            <td className="px-6 py-4"><button onClick={() => handleDeleteIncome(i.id)} disabled={deletingId === i.id} className="text-gray-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"><Trash2 className="h-4 w-4" /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
              }
            </div>
          </div>
        )}

        {activeTab === 'add-expense' && <div className="animate-fadeIn"><ExpenseForm onExpenseAdded={handleExpenseAdded} /></div>}
        {activeTab === 'simulator' && <div className="animate-fadeIn"><BudgetSimulator expenses={expenses} /></div>}
        {activeTab === 'split' && <div className="animate-fadeIn"><ExpenseSplitter onExpenseAdded={loadAll} /></div>}
      </div>

      {/* ADD SAVINGS MODAL */}
      {showSavingsModal && (
        <Modal onClose={() => setShowSavingsModal(false)}>
          <h2 className="text-xl font-bold mb-1 flex items-center gap-2"><PiggyBank className="h-5 w-5 text-amber-400" /> Add to Savings</h2>
          <p className="text-gray-500 text-sm mb-6">How much are you setting aside today? 🐷</p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-2">Amount *</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-lg">₹</span>
                <input type="number" value={savingsForm.amount} onChange={e => setSavingsForm(p => ({ ...p, amount: e.target.value }))}
                  placeholder="e.g. 200" autoFocus style={{ ...inputStyle, paddingLeft: 36, fontSize: 16, fontWeight: 700 }} />
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Note (optional)</label>
              <input type="text" value={savingsForm.note} onChange={e => setSavingsForm(p => ({ ...p, note: e.target.value }))}
                placeholder="e.g. Skipped Swiggy today 💪" style={inputStyle} />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Date</label>
              <input type="date" value={savingsForm.date} onChange={e => setSavingsForm(p => ({ ...p, date: e.target.value }))}
                style={{ ...inputStyle, colorScheme: 'dark' }} />
            </div>
          </div>
          {savingsGoal > 0 && savingsForm.amount && (
            <div className="mt-4 p-3 rounded-xl text-sm" style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }}>
              <p className="text-amber-300">After this: <strong>{fmt(totalSavedThisMonth + Number(savingsForm.amount))}</strong> of <strong>{fmt(savingsGoal)}</strong> goal
                {totalSavedThisMonth + Number(savingsForm.amount) >= savingsGoal ? ' 🎉 GOAL HIT!!' : ` (${fmt(Math.max(savingsGoal - totalSavedThisMonth - Number(savingsForm.amount), 0))} to go)`}
              </p>
            </div>
          )}
          <div className="flex gap-3 mt-6">
            <button onClick={() => setShowSavingsModal(false)} className="flex-1 py-3 rounded-xl text-gray-400 text-sm" style={{ background: 'rgba(255,255,255,0.05)' }}>Cancel</button>
            <button onClick={handleAddSavings} disabled={savingsSaving || !savingsForm.amount} className="flex-1 py-3 rounded-xl font-semibold text-sm hover:opacity-90"
              style={{ background: 'linear-gradient(135deg,#F59E0B,#10B981)', color: '#fff' }}>
              {savingsSaving ? 'Saving…' : 'Add to Savings 🐷'}
            </button>
          </div>
        </Modal>
      )}

      {/* GOAL MODAL */}
      {showGoalModal && (
        <Modal onClose={() => setShowGoalModal(false)}>
          <h2 className="text-xl font-bold mb-1 flex items-center gap-2"><Target className="h-5 w-5 text-purple-400" /> Set Savings Goal</h2>
          <p className="text-gray-500 text-sm mb-6">How much do you want to save this month by manually adding to your savings pot?</p>
          <div className="relative mb-4">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-lg">₹</span>
            <input type="number" value={goalInput} onChange={e => setGoalInput(e.target.value)} placeholder="e.g. 2000" autoFocus
              className="w-full pl-9 pr-4 py-3 rounded-xl text-white text-lg font-semibold placeholder-gray-600"
              style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', outline: 'none' }} />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowGoalModal(false)} className="flex-1 py-3 rounded-xl text-gray-400 text-sm" style={{ background: 'rgba(255,255,255,0.05)' }}>Cancel</button>
            <button onClick={handleSaveGoal} disabled={goalSaving || !goalInput} className="flex-1 py-3 rounded-xl font-semibold text-sm hover:opacity-90"
              style={{ background: 'linear-gradient(135deg,#8B5CF6,#3B82F6)', color: '#fff' }}>
              {goalSaving ? 'Saving…' : 'Set Goal 🎯'}
            </button>
          </div>
        </Modal>
      )}

      {/* INCOME MODAL */}
      {showIncomeModal && (
        <Modal onClose={() => setShowIncomeModal(false)}>
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><ArrowDownCircle className="h-5 w-5 text-emerald-400" /> Record Income</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-2">Amount (₹) *</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">₹</span>
                <input type="number" value={incomeForm.amount} placeholder="0.00" onChange={e => setIncomeForm(p => ({ ...p, amount: e.target.value }))}
                  className="w-full pl-8 pr-4 py-3 rounded-xl text-white placeholder-gray-600"
                  style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', outline: 'none' }} />
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Source *</label>
              <select value={incomeForm.source} onChange={e => setIncomeForm(p => ({ ...p, source: e.target.value }))} className="w-full px-4 py-3 rounded-xl text-white" style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', outline: 'none' }}>
                {['Salary','Freelance','Part-time Job','Stipend','Pocket Money','Scholarship','Gift','Other'].map(s => <option key={s} value={s} style={{ background: '#1e293b' }}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Description *</label>
              <input type="text" value={incomeForm.description} placeholder="e.g. Monthly stipend" onChange={e => setIncomeForm(p => ({ ...p, description: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl text-white placeholder-gray-600"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', outline: 'none' }} />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Date *</label>
              <input type="date" value={incomeForm.date} onChange={e => setIncomeForm(p => ({ ...p, date: e.target.value }))} className="w-full px-4 py-3 rounded-xl text-white" style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', outline: 'none', colorScheme: 'dark' }} />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={() => setShowIncomeModal(false)} className="flex-1 py-3 rounded-xl text-gray-400 text-sm" style={{ background: 'rgba(255,255,255,0.05)' }}>Cancel</button>
            <button onClick={handleAddIncome} disabled={incomeSaving || !incomeForm.amount || !incomeForm.description} className="flex-1 py-3 rounded-xl font-semibold text-sm hover:opacity-90" style={{ background: 'linear-gradient(135deg,#10B981,#3B82F6)', color: '#fff' }}>
              {incomeSaving ? 'Saving…' : 'Add Income 💰'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
