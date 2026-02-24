import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { categories } from '../data/mockData'
import { insertExpense } from '../lib/expenses'
import { Plus, CheckCircle } from 'lucide-react'

interface ExpenseFormData {
  amount: number
  category: string
  description: string
  date: string
  note?: string
}

interface ExpenseFormProps {
  onExpenseAdded: () => void
}

export const ExpenseForm: React.FC<ExpenseFormProps> = ({ onExpenseAdded }) => {
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ExpenseFormData>()

  const onSubmit = async (data: ExpenseFormData) => {
    setLoading(true); setServerError(null); setSuccess(false)
    try {
      await insertExpense({
        amount: Number(data.amount),
        category: data.category,
        description: data.description.trim(),
        date: data.date,
        note: data.note?.trim() || undefined,
      })
      reset(); setSuccess(true)
      onExpenseAdded()
      setTimeout(() => setSuccess(false), 3000)
    } catch (e: any) { setServerError(e.message) }
    finally { setLoading(false) }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '13px 16px', borderRadius: 12, fontSize: 14,
    background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)',
    color: '#fff', outline: 'none', boxSizing: 'border-box',
  }

  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: 13, fontWeight: 500,
    color: 'rgba(255,255,255,0.6)', marginBottom: 8,
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="rounded-2xl p-8" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="rounded-full p-2" style={{ background: 'rgba(59,130,246,0.2)' }}>
            <Plus className="h-6 w-6 text-blue-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Add New Expense</h2>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 14 }}>Track your spending to stay on budget</p>
          </div>
        </div>

        {/* Success */}
        {success && (
          <div className="mb-6 flex items-center gap-2 p-4 rounded-xl" style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)' }}>
            <CheckCircle className="h-5 w-5 text-emerald-400" />
            <span className="text-emerald-400 font-medium">Expense added successfully!</span>
          </div>
        )}

        {/* Error */}
        {serverError && (
          <div className="mb-6 p-4 rounded-xl" style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)' }}>
            <span className="text-red-400">{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

          {/* Amount + Category row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label style={labelStyle}>Amount *</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">₹</span>
                <input type="number" step="0.01" placeholder="0.00"
                  {...register('amount', {
                    required: 'Amount is required',
                    min: { value: 0.01, message: 'Must be greater than 0' },
                  })}
                  style={{ ...inputStyle, paddingLeft: 32 }}
                  onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.6)'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
                />
              </div>
              {errors.amount && <p className="text-red-400 text-xs mt-1">{errors.amount.message}</p>}
            </div>

            <div>
              <label style={labelStyle}>Category *</label>
              <select
                {...register('category', { required: 'Category is required' })}
                style={{ ...inputStyle, cursor: 'pointer' }}
                onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.6)'}
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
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
            <input type="text" placeholder="What did you spend on?"
              {...register('description', {
                required: 'Description is required',
                minLength: { value: 2, message: 'At least 2 characters' },
              })}
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.6)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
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
              onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.6)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
            />
            {errors.date && <p className="text-red-400 text-xs mt-1">{errors.date.message}</p>}
          </div>

          {/* Note */}
          <div>
            <label style={{ ...labelStyle }}>
              Note <span style={{ color: 'rgba(255,255,255,0.25)', fontSize: 12 }}>(optional)</span>
            </label>
            <textarea rows={2} placeholder="Any extra details…"
              {...register('note')}
              style={{ ...inputStyle, resize: 'none' }}
              onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.6)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
            />
          </div>

          {/* Submit */}
          <button type="submit" disabled={loading}
            className="w-full py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all hover:opacity-90 hover:scale-[1.01]"
            style={{
              background: loading ? 'rgba(59,130,246,0.4)' : 'linear-gradient(135deg,#3B82F6,#10B981)',
              color: '#fff', fontSize: 15,
              boxShadow: '0 8px 24px rgba(59,130,246,0.3)',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}>
            {loading ? 'Saving…' : <><Plus className="h-4 w-4" /> Add Expense</>}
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
