// ============================================================
// budget.ts  –  monthly budget & income tracking
// ============================================================
import { supabase } from './supabase'

export interface MonthlyBudget {
  id: string
  user_id: string
  month: string        // format: "2026-02"
  budget_limit: number
  created_at?: string
}

export interface Income {
  id: string
  user_id: string
  amount: number
  source: string
  description: string
  date: string
  created_at?: string
}

// ── Get budget for current month ─────────────────────────────
export async function fetchMonthlyBudget(month: string): Promise<MonthlyBudget | null> {
  const { data, error } = await supabase
    .from('monthly_budgets')
    .select('*')
    .eq('month', month)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return data
}

// ── Set / update budget for a month ─────────────────────────
export async function upsertMonthlyBudget(month: string, budget_limit: number): Promise<MonthlyBudget> {
  if (budget_limit <= 0) throw new Error('Budget must be greater than 0')

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('monthly_budgets')
    .upsert({ user_id: user.id, month, budget_limit }, { onConflict: 'user_id,month' })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

// ── Fetch all income entries ─────────────────────────────────
export async function fetchIncome(): Promise<Income[]> {
  const { data, error } = await supabase
    .from('income')
    .select('*')
    .order('date', { ascending: false })

  if (error) throw new Error(error.message)
  return data ?? []
}

// ── Add income entry ─────────────────────────────────────────
export async function insertIncome(income: Omit<Income, 'id' | 'user_id' | 'created_at'>): Promise<Income> {
  if (!income.amount || income.amount <= 0) throw new Error('Amount must be greater than 0')
  if (!income.source?.trim()) throw new Error('Source is required')
  if (!income.description?.trim()) throw new Error('Description is required')
  if (!income.date) throw new Error('Date is required')

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('income')
    .insert({ ...income, user_id: user.id })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

// ── Delete income entry ──────────────────────────────────────
export async function deleteIncome(id: string): Promise<void> {
  const { error } = await supabase.from('income').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// ── Get current month string (e.g. "2026-02") ────────────────
export function currentMonthKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

// ── Savings Goals ────────────────────────────────────────────

export interface SavingsGoal {
  id: string
  user_id: string
  month: string
  goal_amount: number
  created_at?: string
}

export async function fetchSavingsGoal(month: string): Promise<SavingsGoal | null> {
  const { data, error } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('month', month)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data
}

export async function upsertSavingsGoal(month: string, goal_amount: number): Promise<SavingsGoal> {
  if (goal_amount <= 0) throw new Error('Savings goal must be greater than 0')
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('savings_goals')
    .upsert({ user_id: user.id, month, goal_amount }, { onConflict: 'user_id,month' })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

// ── Savings Deposits ─────────────────────────────────────────

export interface SavingsDeposit {
  id: string
  user_id: string
  amount: number
  note: string
  date: string
  created_at?: string
}

export async function fetchSavingsDeposits(): Promise<SavingsDeposit[]> {
  const { data, error } = await supabase
    .from('savings_deposits')
    .select('*')
    .order('date', { ascending: false })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function insertSavingsDeposit(deposit: Omit<SavingsDeposit, 'id' | 'user_id' | 'created_at'>): Promise<SavingsDeposit> {
  if (!deposit.amount || deposit.amount <= 0) throw new Error('Amount must be greater than 0')
  if (!deposit.date) throw new Error('Date is required')
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  const { data, error } = await supabase
    .from('savings_deposits')
    .insert({ ...deposit, user_id: user.id })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function deleteSavingsDeposit(id: string): Promise<void> {
  const { error } = await supabase.from('savings_deposits').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
