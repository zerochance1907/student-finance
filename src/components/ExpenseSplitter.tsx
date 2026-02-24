import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useAuth } from '../contexts/AuthContext'
import { categories } from '../data/mockData'
import { insertSharedExpense, calculateDebts } from '../lib/sharedExpenses'
import { Users, UserPlus, Trash2, CheckCircle } from 'lucide-react'

interface SplitFormData {
  totalAmount: number
  description: string
  category: string
  date: string
}

interface Participant {
  id: string
  name: string
  email: string
  share: number
}

interface ExpenseSplitterProps {
  onExpenseAdded: () => void
}

export const ExpenseSplitter: React.FC<ExpenseSplitterProps> = ({ onExpenseAdded }) => {
  const { user } = useAuth()
  const [participants, setParticipants] = useState<Participant[]>([
    { id: '1', name: user?.email?.split('@')[0] || 'You', email: user?.email || '', share: 0 },
  ])
  const [loading, setLoading] = useState(false)
  const [splitMethod, setSplitMethod] = useState<'equal' | 'custom'>('equal')
  const [success, setSuccess] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [debts, setDebts] = useState<{ from: string; to: string; amount: number }[]>([])

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<SplitFormData>()
  const totalAmount = Number(watch('totalAmount') || 0)

  const addParticipant = () =>
    setParticipants(p => [...p, { id: Date.now().toString(), name: '', email: '', share: 0 }])

  const removeParticipant = (id: string) =>
    setParticipants(p => p.length > 1 ? p.filter(x => x.id !== id) : p)

  const updateParticipant = (id: string, field: keyof Participant, value: string | number) =>
    setParticipants(p => p.map(x => x.id === id ? { ...x, [field]: value } : x))

  const calculatedShares = (): Participant[] => {
    if (splitMethod === 'equal') {
      const share = totalAmount / participants.length
      return participants.map(p => ({ ...p, share }))
    }
    return participants
  }

  const totalShares = calculatedShares().reduce((s, p) => s + (p.share || 0), 0)

  const onSubmit = async (data: SplitFormData) => {
    setLoading(true); setServerError(null); setSuccess(false)
    const shares = calculatedShares()
    const payer = participants[0].name
    try {
      const saved = await insertSharedExpense({
        title: data.description, amount: Number(data.totalAmount),
        split_between: shares, paid_by: payer, category: data.category, date: data.date,
      })
      setDebts(calculateDebts(saved))
      setSuccess(true); onExpenseAdded()
      reset()
      setParticipants([{ id: '1', name: user?.email?.split('@')[0] || 'You', email: user?.email || '', share: 0 }])
    } catch (e: any) { setServerError(e.message) }
    finally { setLoading(false) }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '12px 16px', borderRadius: 10, fontSize: 14,
    background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)',
    color: '#fff', outline: 'none', boxSizing: 'border-box', transition: 'border .2s',
  }

  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: 13, fontWeight: 500,
    color: 'rgba(255,255,255,0.6)', marginBottom: 8,
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="rounded-2xl p-8" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="rounded-full p-2" style={{ background: 'rgba(16,185,129,0.2)' }}>
            <Users className="h-6 w-6 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Split Expenses</h2>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 14 }}>Share costs with friends and roommates</p>
          </div>
        </div>

        {/* Success */}
        {success && (
          <div className="mb-6 p-4 rounded-xl" style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)' }}>
            <div className="flex items-center gap-2 text-emerald-400 font-medium mb-2">
              <CheckCircle className="h-5 w-5" /> Expense split saved!
            </div>
            {debts.length > 0 && debts.map((d, i) => (
              <p key={i} className="text-sm text-emerald-300">
                <strong>{d.from}</strong> owes <strong>{d.to}</strong> — ₹{d.amount.toFixed(2)}
              </p>
            ))}
          </div>
        )}

        {/* Error */}
        {serverError && (
          <div className="mb-6 p-4 rounded-xl" style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)' }}>
            <span className="text-red-400">{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

          {/* Amount + Category */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label style={labelStyle}>Total Amount *</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">₹</span>
                <input type="number" step="0.01" placeholder="0.00"
                  {...register('totalAmount', { required: 'Amount is required', min: { value: 0.01, message: 'Must be greater than 0' } })}
                  style={{ ...inputStyle, paddingLeft: 32 }}
                  onFocus={e => e.target.style.borderColor = 'rgba(16,185,129,0.6)'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                />
              </div>
              {errors.totalAmount && <p className="text-red-400 text-xs mt-1">{errors.totalAmount.message}</p>}
            </div>

            <div>
              <label style={labelStyle}>Category *</label>
              <select
                {...register('category', { required: 'Category is required' })}
                style={{ ...inputStyle, cursor: 'pointer' }}
                onFocus={e => e.target.style.borderColor = 'rgba(16,185,129,0.6)'}
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
              >
                <option value="" style={{ background: '#0f172a', color: '#9ca3af' }}>Select a category</option>
                {categories.map(c => (
                  <option key={c} value={c} style={{ background: '#0f172a', color: '#fff' }}>{c}</option>
                ))}
              </select>
              {errors.category && <p className="text-red-400 text-xs mt-1">{errors.category.message}</p>}
            </div>
          </div>

          {/* Description */}
          <div>
            <label style={labelStyle}>Description *</label>
            <input type="text" placeholder="What was this expense for?"
              {...register('description', { required: 'Description is required' })}
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'rgba(16,185,129,0.6)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
            />
            {errors.description && <p className="text-red-400 text-xs mt-1">{errors.description.message}</p>}
          </div>

          {/* Date */}
          <div>
            <label style={labelStyle}>Date *</label>
            <input type="date"
              {...register('date', { required: 'Date is required' })}
              defaultValue={new Date().toISOString().split('T')[0]}
              style={{ ...inputStyle, colorScheme: 'dark' }}
              onFocus={e => e.target.style.borderColor = 'rgba(16,185,129,0.6)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
            />
            {errors.date && <p className="text-red-400 text-xs mt-1">{errors.date.message}</p>}
          </div>

          {/* Participants */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white">Participants</h3>
              <div className="flex items-center gap-3">
                <select
                  value={splitMethod}
                  onChange={e => setSplitMethod(e.target.value as 'equal' | 'custom')}
                  style={{ ...inputStyle, width: 'auto', padding: '8px 12px', fontSize: 13 }}
                >
                  <option value="equal" style={{ background: '#0f172a' }}>Split equally</option>
                  <option value="custom" style={{ background: '#0f172a' }}>Custom amounts</option>
                </select>
                <button type="button" onClick={addParticipant}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all hover:scale-105"
                  style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', border: '1px solid rgba(16,185,129,0.25)' }}>
                  <UserPlus className="h-4 w-4" /> Add Person
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {participants.map((p, index) => (
                <div key={p.id} className="flex items-center gap-3 p-4 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input type="text" placeholder="Name" value={p.name}
                      onChange={e => updateParticipant(p.id, 'name', e.target.value)}
                      disabled={index === 0}
                      style={{ ...inputStyle, opacity: index === 0 ? 0.5 : 1 }}
                      onFocus={e => e.target.style.borderColor = 'rgba(16,185,129,0.5)'}
                      onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                    />
                    <input type="email" placeholder="Email" value={p.email}
                      onChange={e => updateParticipant(p.id, 'email', e.target.value)}
                      disabled={index === 0}
                      style={{ ...inputStyle, opacity: index === 0 ? 0.5 : 1 }}
                      onFocus={e => e.target.style.borderColor = 'rgba(16,185,129,0.5)'}
                      onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                    />
                    {splitMethod === 'custom' ? (
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">₹</span>
                        <input type="number" step="0.01" placeholder="Amount"
                          value={p.share || ''}
                          onChange={e => updateParticipant(p.id, 'share', Number(e.target.value))}
                          style={{ ...inputStyle, paddingLeft: 28 }}
                          onFocus={e => e.target.style.borderColor = 'rgba(16,185,129,0.5)'}
                          onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                        />
                      </div>
                    ) : (
                      <div className="flex items-center px-4 py-3 rounded-xl text-sm font-semibold text-emerald-400"
                        style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
                        ₹{(totalAmount / participants.length).toFixed(2)}
                      </div>
                    )}
                  </div>
                  {index > 0 && (
                    <button type="button" onClick={() => removeParticipant(p.id)}
                      className="p-2 rounded-lg text-gray-600 hover:text-red-400 transition-colors"
                      style={{ background: 'rgba(255,255,255,0.05)' }}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Custom mismatch warning */}
            {splitMethod === 'custom' && Math.abs(totalShares - totalAmount) > 0.01 && (
              <div className="mt-3 p-3 rounded-xl text-sm" style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)' }}>
                <span className="text-amber-400">⚠️ Shares total (₹{totalShares.toFixed(2)}) don't match total (₹{totalAmount.toFixed(2)})</span>
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="rounded-xl p-5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <h4 className="font-medium text-sm mb-3" style={{ color: 'rgba(255,255,255,0.6)' }}>Split Summary</h4>
            <div className="space-y-2">
              {calculatedShares().map(p => (
                <div key={p.id} className="flex justify-between text-sm">
                  <span style={{ color: 'rgba(255,255,255,0.5)' }}>{p.name || '(unnamed)'}</span>
                  <span className="font-semibold text-emerald-400">₹{(p.share || 0).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Submit */}
          <button type="submit"
            disabled={loading || (splitMethod === 'custom' && Math.abs(totalShares - totalAmount) > 0.01)}
            className="w-full py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all hover:opacity-90 hover:scale-[1.01]"
            style={{
              background: 'linear-gradient(135deg,#10B981,#3B82F6)',
              color: '#fff', fontSize: 15,
              boxShadow: '0 8px 24px rgba(16,185,129,0.3)',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
            }}>
            {loading ? 'Saving…' : <><Users className="h-4 w-4" /> Create Expense Split</>}
          </button>
        </form>

        <style>{`
          input[type=date]::-webkit-calendar-picker-indicator { filter: invert(0.8); cursor: pointer; }
          select option { background: #0f172a !important; color: #fff !important; }
        `}</style>
      </div>
    </div>
  )
}
