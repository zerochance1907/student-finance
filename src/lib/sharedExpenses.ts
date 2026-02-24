// ============================================================
// sharedExpenses.ts  –  Supabase queries for shared expenses
// ============================================================
import { supabase } from './supabase'

export interface Participant {
  id: string
  name: string
  email: string
  share: number
}

export interface SharedExpense {
  id: string
  user_id: string
  title: string
  amount: number
  split_between: Participant[]
  paid_by: string
  category?: string
  date: string
  created_at?: string
}

// ── insert shared expense and return who owes whom ───────────
export async function insertSharedExpense(
  expense: Omit<SharedExpense, 'id' | 'user_id' | 'created_at'>
): Promise<SharedExpense> {
  if (!expense.amount || expense.amount <= 0) throw new Error('Amount must be greater than 0')
  if (!expense.title?.trim()) throw new Error('Title is required')
  if (!expense.split_between?.length) throw new Error('At least one participant required')

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('shared_expenses')
    .insert({ ...expense, user_id: user.id })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

// ── fetch all shared expenses for current user ───────────────
export async function fetchSharedExpenses(): Promise<SharedExpense[]> {
  const { data, error } = await supabase
    .from('shared_expenses')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data ?? []
}

// ── calculate who owes whom ──────────────────────────────────
// Returns array of { from, to, amount }
export function calculateDebts(expense: SharedExpense) {
  const payer = expense.paid_by
  return expense.split_between
    .filter(p => p.name !== payer && p.share > 0)
    .map(p => ({ from: p.name, to: payer, amount: p.share }))
}
