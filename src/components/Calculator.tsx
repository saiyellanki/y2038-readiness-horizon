import { useMemo, useState } from 'react'
import { copyText, downloadText, toCsv } from '../lib/export'
import {
  MITIGATIONS,
  STACKS,
  computeReadiness,
  type ChecklistItem,
  type ReadinessResult,
} from '../lib/readiness'

interface CalculatorProps {
  selectedIds: string[]
  horizonYears: number
  replacementYears: number
  checked: Record<string, boolean>
  onToggle: (id: string) => void
  onHorizon: (value: number) => void
  onReplacement: (value: number) => void
  onCheck: (id: string, value: boolean) => void
}

function checklistMarkdown(result: ReadinessResult, checked: Record<string, boolean>, selectedIds: string[]): string {
  const lines = [
    '# Y2038 Readiness & Horizon — Migration Checklist',
    '',
    `- Current year: ${result.currentYear}`,
    `- Longest future date horizon: ${result.horizonYears} years`,
    `- Hardware / vendor replacement cycle: ${result.replacementYears} years`,
    `- First break: ${result.firstBreakLabel}`,
    `- Readiness score: ${result.score} / 100 (${result.tier})`,
    `- Selected exposures: ${selectedIds.join(', ') || 'none'}`,
    '',
    '## Score breakdown',
    ...result.breakdown.map((row) => `- ${row.label}: ${row.delta > 0 ? '+' : ''}${row.delta} — ${row.reason}`),
    '',
    '## Checklist',
    ...result.checklist.map((item) => `- [${checked[item.id] ? 'x' : ' '}] (${item.phase}) ${item.title} — ${item.detail}`),
    '',
    '## Phased timeline',
    ...result.timeline.flatMap((phase) => [`### ${phase.years} — ${phase.title}`, ...phase.items.map((item) => `- ${item}`), '']),
  ]
  return lines.join('\n')
}

function checklistJson(result: ReadinessResult, checked: Record<string, boolean>, selectedIds: string[]): string {
  return JSON.stringify(
    {
      product: 'Y2038 Readiness & Horizon',
      generatedAt: new Date().toISOString(),
      currentYear: result.currentYear,
      horizonYears: result.horizonYears,
      replacementYears: result.replacementYears,
      firstBreakYear: result.firstBreakYear,
      firstBreakLabel: result.firstBreakLabel,
      score: result.score,
      tier: result.tier,
      selectedIds,
      breakdown: result.breakdown,
      checklist: result.checklist.map((item) => ({ ...item, done: Boolean(checked[item.id]) })),
      timeline: result.timeline,
    },
    null,
    2,
  )
}

function checklistCsv(result: ReadinessResult, checked: Record<string, boolean>): string {
  const rows: Array<Array<string | number | boolean>> = [
    ['id', 'category', 'phase', 'title', 'detail', 'done'],
    ...result.checklist.map((item) => [item.id, item.category, item.phase, item.title, item.detail, Boolean(checked[item.id])]),
  ]
  return toCsv(rows)
}

export function Calculator({
  selectedIds,
  horizonYears,
  replacementYears,
  checked,
  onToggle,
  onHorizon,
  onReplacement,
  onCheck,
}: CalculatorProps) {
  const [status, setStatus] = useState('')
  const selected = useMemo(() => new Set(selectedIds), [selectedIds])
  const checkedIds = useMemo(() => Object.keys(checked).filter((id) => checked[id]), [checked])
  const result = useMemo(
    () => computeReadiness({ selectedIds, horizonYears, replacementYears, checkedIds }),
    [selectedIds, horizonYears, replacementYears, checkedIds],
  )

  const flash = (message: string) => {
    setStatus(message)
    window.setTimeout(() => setStatus(''), 2200)
  }

  const exportMarkdown = () => {
    downloadText('y2038-readiness-checklist.md', checklistMarkdown(result, checked, selectedIds), 'text/markdown')
    flash('Markdown checklist downloaded')
  }
  const exportJson = () => {
    downloadText('y2038-readiness-checklist.json', checklistJson(result, checked, selectedIds), 'application/json')
    flash('JSON checklist downloaded')
  }
  const exportCsv = () => {
    downloadText('y2038-readiness-checklist.csv', checklistCsv(result, checked), 'text/csv')
    flash('CSV checklist downloaded')
  }
  const copyMarkdown = async () => {
    await copyText(checklistMarkdown(result, checked, selectedIds))
    flash('Checklist copied to clipboard')
  }

  const doneCount = result.checklist.filter((item) => checked[item.id]).length

  return (
    <div className="stack-lg">
      <section className="hero-panel">
        <p className="eyebrow">Enterprise readiness & systems migration</p>
        <h2>When does 2038 become your problem?</h2>
        <p className="lede">
          Signed 32-bit Unix time overflows on <strong>19 January 2038 at 03:14:07 UTC</strong>. Long contracts,
          certificates, and hardware lives pull that date forward. A 15-year horizon means exposure already started in 2023.
        </p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Stack & exposure</h3>
          <p>Select every area that still stores or computes time in 32 bits.</p>
        </div>
        <div className="stack-grid">
          {STACKS.map((stack) => (
            <article key={stack.id} className="stack-card">
              <header>
                <h4>{stack.label}</h4>
                <p>{stack.summary}</p>
              </header>
              <ul>
                {stack.items.map((item) => (
                  <li key={item.id}>
                    <label className="check-row">
                      <input
                        type="checkbox"
                        checked={selected.has(item.id)}
                        onChange={() => onToggle(item.id)}
                      />
                      <span>
                        <strong>{item.label}</strong>
                        <em>{item.detail}</em>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <div className="mitigation-row">
          {MITIGATIONS.map((item) => (
            <label key={item.id} className="check-row compact">
              <input type="checkbox" checked={selected.has(item.id)} onChange={() => onToggle(item.id)} />
              <span>
                <strong>{item.label}</strong>
                <em>{item.detail}</em>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="panel slider-panel">
        <div className="slider-block">
          <label htmlFor="horizon">
            Longest future date horizon
            <strong>{horizonYears} years</strong>
          </label>
          <input
            id="horizon"
            type="range"
            min={1}
            max={30}
            value={horizonYears}
            onChange={(event) => onHorizon(Number(event.target.value))}
          />
          <p>Mortgages, bonds, leases, warranties, certificate lifetimes, and retention windows.</p>
        </div>
        <div className="slider-block">
          <label htmlFor="cycle">
            Hardware / vendor replacement cycle
            <strong>{replacementYears} years</strong>
          </label>
          <input
            id="cycle"
            type="range"
            min={1}
            max={15}
            value={replacementYears}
            onChange={(event) => onReplacement(Number(event.target.value))}
          />
          <p>How long fielded hardware, appliances, and vendor platforms typically stay in service.</p>
        </div>
      </section>

      <section className="metrics">
        <article className={`metric ${result.alreadyInBreakHorizon ? 'alert' : ''}`}>
          <p className="eyebrow">First break year</p>
          <h3>{result.firstBreakYear}</h3>
          <p>{result.firstBreakLabel}</p>
          <small>
            Computed as 2038 − {result.horizonYears}. Overflow year is 2038; planning year is {result.currentYear}.
          </small>
        </article>
        <article className={`metric tier-${result.tier.toLowerCase()}`}>
          <p className="eyebrow">Readiness score</p>
          <div className="score-wrap">
            <ScoreRing score={result.score} />
            <div>
              <h3>{result.score}</h3>
              <p className="tier-label">{result.tier} risk</p>
            </div>
          </div>
          <small>{result.yearsUntilOverflow} years remain until the overflow instant.</small>
        </article>
        <article className="metric">
          <p className="eyebrow">Replacement outlook</p>
          <h3>{result.replacementCrossesOverflow ? 'Crosses 2038' : 'Clears before 2038'}</h3>
          <p>
            Gear replaced on a {result.replacementYears}-year cycle{' '}
            {result.replacementCrossesOverflow
              ? 'can still be in production at the overflow.'
              : 'can leave service before the overflow if retirement starts now.'}
          </p>
        </article>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Why this score</h3>
          <p>Each selected exposure, horizon effect, and completed control moves the 0–100 score.</p>
        </div>
        <ul className="breakdown">
          {result.breakdown.map((row) => (
            <li key={`${row.label}-${row.reason}`}>
              <span className={row.delta < 0 ? 'delta neg' : row.delta > 0 ? 'delta pos' : 'delta'}>
                {row.delta > 0 ? '+' : ''}
                {row.delta}
              </span>
              <div>
                <strong>{row.label}</strong>
                <p>{row.reason}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Phased migration timeline (2027–2035)</h3>
          <p>Tailored to the stack you selected. Use it as a planning spine, then assign owners.</p>
        </div>
        <ol className="timeline">
          {result.timeline.map((phase) => (
            <li key={phase.years}>
              <div className="when">{phase.years}</div>
              <div>
                <h4>{phase.title}</h4>
                <ul>
                  {phase.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel">
        <div className="panel-head split">
          <div>
            <h3>Readiness & migration checklist</h3>
            <p>
              {doneCount} of {result.checklist.length} actions complete. Progress is stored in this browser.
            </p>
          </div>
          <div className="btn-row">
            <button type="button" onClick={exportMarkdown}>
              Export Markdown
            </button>
            <button type="button" onClick={exportJson}>
              Export JSON
            </button>
            <button type="button" onClick={exportCsv}>
              Export CSV
            </button>
            <button type="button" className="ghost" onClick={() => void copyMarkdown()}>
              Copy to clipboard
            </button>
          </div>
        </div>
        {status ? <p className="status-line">{status}</p> : null}
        <ChecklistList items={result.checklist} checked={checked} onCheck={onCheck} />
      </section>
    </div>
  )
}

function ChecklistList({
  items,
  checked,
  onCheck,
}: {
  items: ChecklistItem[]
  checked: Record<string, boolean>
  onCheck: (id: string, value: boolean) => void
}) {
  return (
    <ul className="checklist">
      {items.map((item) => (
        <li key={item.id}>
          <label className="check-row">
            <input
              type="checkbox"
              checked={Boolean(checked[item.id])}
              onChange={(event) => onCheck(item.id, event.target.checked)}
            />
            <span>
              <strong>
                {item.title} <small>{item.phase}</small>
              </strong>
              <em>
                {item.category} — {item.detail}
              </em>
            </span>
          </label>
        </li>
      ))}
    </ul>
  )
}

function ScoreRing({ score }: { score: number }) {
  const radius = 28
  const circ = 2 * Math.PI * radius
  const offset = circ - (score / 100) * circ
  return (
    <svg className="score-ring" viewBox="0 0 72 72" aria-hidden="true">
      <circle cx="36" cy="36" r={radius} className="ring-bg" />
      <circle
        cx="36"
        cy="36"
        r={radius}
        className="ring-fg"
        strokeDasharray={circ}
        strokeDashoffset={offset}
      />
    </svg>
  )
}
