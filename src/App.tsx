import { useEffect, useMemo, useState } from 'react'
import { Calculator } from './components/Calculator'
import { Footer } from './components/Footer'
import { Scanner } from './components/Scanner'
import { Simulator } from './components/Simulator'
import { loadState, saveState, type PersistedState } from './lib/storage'
import './index.css'

type TabId = 'horizon' | 'scanner' | 'simulator'

const TABS: Array<{ id: TabId; label: string; hint: string }> = [
  { id: 'horizon', label: 'Horizon & Readiness', hint: 'Calculator' },
  { id: 'scanner', label: 'Code & Schema Scanner', hint: 'Local scan' },
  { id: 'simulator', label: 'Epoch Overflow Simulator', hint: 'Live wrap' },
]

export default function App() {
  const [tab, setTab] = useState<TabId>('horizon')
  const [state, setState] = useState<PersistedState>(() => loadState())

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
    saveState(state)
  }, [state])

  const selectedSet = useMemo(() => new Set(state.selectedIds), [state.selectedIds])

  const toggle = (id: string) => {
    setState((prev) => {
      const next = new Set(prev.selectedIds)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return { ...prev, selectedIds: [...next] }
    })
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="brand">
          <div className="mark" aria-hidden="true">
            38
          </div>
          <div>
            <p className="eyebrow">Enterprise readiness & systems migration</p>
            <h1>Y2038 Readiness & Horizon</h1>
          </div>
        </div>
        <button
          type="button"
          className="ghost theme-toggle"
          onClick={() => setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))}
        >
          {state.theme === 'dark' ? 'Light theme' : 'Dark theme'}
        </button>
      </header>

      <nav className="tabs" aria-label="Primary">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'active' : ''}
            aria-current={tab === item.id ? 'page' : undefined}
            onClick={() => setTab(item.id)}
          >
            <span>{item.label}</span>
            <small>{item.hint}</small>
          </button>
        ))}
      </nav>

      <main>
        {tab === 'horizon' ? (
          <Calculator
            selectedIds={state.selectedIds}
            horizonYears={state.horizonYears}
            replacementYears={state.replacementYears}
            checked={state.checked}
            onToggle={toggle}
            onHorizon={(horizonYears) => setState((prev) => ({ ...prev, horizonYears }))}
            onReplacement={(replacementYears) => setState((prev) => ({ ...prev, replacementYears }))}
            onCheck={(id, value) =>
              setState((prev) => ({ ...prev, checked: { ...prev.checked, [id]: value } }))
            }
          />
        ) : null}
        {tab === 'scanner' ? <Scanner /> : null}
        {tab === 'simulator' ? <Simulator /> : null}
      </main>

      <Footer />
      <span className="sr-only">{selectedSet.size} exposures selected</span>
    </div>
  )
}
