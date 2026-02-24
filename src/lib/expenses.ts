// ============================================================
// expenses.ts  –  all Supabase queries for expenses
// ============================================================
import { supabase } from './supabase'

export interface Expense {
  id: string
  user_id: string
  amount: number
  category: string
  description: string
  date: string
  note?: string
  created_at?: string
}

export type NewExpense = Omit<Expense, 'id' | 'user_id' | 'created_at'>

// ── fetch all expenses for the current user ──────────────────
export async function fetchExpenses(): Promise<Expense[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .order('date', { ascending: false })

  if (error) throw new Error(error.message)
  return data ?? []
}

// ── insert a single expense ──────────────────────────────────
export async function insertExpense(expense: NewExpense): Promise<Expense> {
  // Validation
  if (!expense.amount || expense.amount <= 0) throw new Error('Amount must be greater than 0')
  if (!expense.category?.trim()) throw new Error('Category is required')
  if (!expense.description?.trim()) throw new Error('Description is required')
  if (!expense.date) throw new Error('Date is required')

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('expenses')
    .insert({ ...expense, user_id: user.id })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

// ── delete an expense by id ──────────────────────────────────
export async function deleteExpense(id: string): Promise<void> {
  const { error } = await supabase.from('expenses').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
