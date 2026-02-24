// ============================================================
// analytics.ts  –  behaviour analysis & financial personality
// ============================================================
import { Expense } from './expenses'

// Categories considered "essential"
const ESSENTIAL_CATEGORIES = new Set([
  'Bills & Utilities',
  'Education',
  'Health & Fitness',
  'Transportation',
])

// ── helpers ──────────────────────────────────────────────────

/** Filter expenses to the current calendar month */
export function currentMonthExpenses(expenses: Expense[]): Expense[] {
  const now = new Date()
  return expenses.filter(e => {
    const d = new Date(e.date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
}

/** Total spent across an array of expenses */
export function totalSpent(expenses: Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.amount, 0)
}

/** Burn rate = total spent this month / days elapsed so far */
export function burnRate(expenses: Expense[]): number {
  const monthly = currentMonthExpenses(expenses)
  const spent = totalSpent(monthly)
  const dayElapsed = new Date().getDate()
  return dayElapsed > 0 ? spent / dayElapsed : 0
}

/** Projected burn rate after applying a spending reduction (0–1 fraction) */
export function projectedBurnRate(expenses: Expense[], reductionFraction: number): number {
  return burnRate(expenses) * (1 - reductionFraction)
}

/** Ratio of essential vs non-essential spending (0–100 each) */
export function essentialRatio(expenses: Expense[]): { essential: number; nonEssential: number } {
  const monthly = currentMonthExpenses(expenses)
  const essentialTotal = monthly
    .filter(e => ESSENTIAL_CATEGORIES.has(e.category))
    .reduce((sum, e) => sum + e.amount, 0)
  const total = totalSpent(monthly)

  if (total === 0) return { essential: 0, nonEssential: 0 }

  const essentialPct = Math.round((essentialTotal / total) * 100)
  return { essential: essentialPct, nonEssential: 100 - essentialPct }
}

/** Category that has the highest total spending */
export function dominantCategory(expenses: Expense[]): string {
  if (!expenses.length) return 'N/A'
  const monthly = currentMonthExpenses(expenses)

  const totals: Record<string, number> = {}
  monthly.forEach(e => {
    totals[e.category] = (totals[e.category] ?? 0) + e.amount
  })

  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1])
  return sorted[0]?.[0] ?? 'N/A'
}

/**
 * Financial personality based on spending patterns:
 *  - Saver        → spends < 60 % of estimated income OR essential ratio >= 70 %
 *  - Balanced     → essential ratio 50–69 %
 *  - Impulse Spender → non-essential ratio > 50 %
 *
 * We derive "estimated income" loosely from monthlyExpenses × 1.5 when no income is given.
 */
export type Personality = 'Saver' | 'Balanced' | 'Impulse Spender'

export function financialPersonality(expenses: Expense[]): {
  label: Personality
  description: string
  emoji: string
} {
  const { essential } = essentialRatio(expenses)

  if (essential >= 70) {
    return {
      label: 'Saver',
      emoji: '💰',
      description: 'Most of your spending covers essentials. You\'re financially disciplined!',
    }
  }
  if (essential >= 50) {
    return {
      label: 'Balanced',
      emoji: '⚖️',
      description: 'Good mix of essential and lifestyle spending. Keep it up!',
    }
  }
  return {
    label: 'Impulse Spender',
    emoji: '🛍️',
    description: 'Most spending goes to non-essentials. Consider tracking discretionary expenses more closely.',
  }
}

/** Potential monthly savings if spending is reduced by a percentage */
export function potentialSavings(
  expenses: Expense[],
  reductionPct: number,
  monthlyIncome: number
): number {
  const monthly = totalSpent(currentMonthExpenses(expenses))
  const newExpenses = monthly * (1 - reductionPct / 100)
  return monthlyIncome - newExpenses
}
