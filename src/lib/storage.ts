const KEY = 'y2038-horizon-state-v1'

export interface PersistedState {
  selectedIds: string[]
  horizonYears: number
  replacementYears: number
  checked: Record<string, boolean>
  theme: 'dark' | 'light'
}

export const DEFAULT_STATE: PersistedState = {
  selectedIds: ['mysql-timestamp', 'int32-epoch', 'linux32', 'mortgages'],
  horizonYears: 15,
  replacementYears: 10,
  checked: {},
  theme: 'dark',
}

export function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULT_STATE, selectedIds: [...DEFAULT_STATE.selectedIds] }
    const parsed = JSON.parse(raw) as Partial<PersistedState>
    return {
      selectedIds: Array.isArray(parsed.selectedIds) ? parsed.selectedIds.filter((id) => typeof id === 'string') : [...DEFAULT_STATE.selectedIds],
      horizonYears: clampInt(parsed.horizonYears, 1, 30, DEFAULT_STATE.horizonYears),
      replacementYears: clampInt(parsed.replacementYears, 1, 15, DEFAULT_STATE.replacementYears),
      checked: parsed.checked && typeof parsed.checked === 'object' ? parsed.checked : {},
      theme: parsed.theme === 'light' ? 'light' : 'dark',
    }
  } catch {
    return { ...DEFAULT_STATE, selectedIds: [...DEFAULT_STATE.selectedIds] }
  }
}

export function saveState(state: PersistedState): void {
  localStorage.setItem(KEY, JSON.stringify(state))
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}
