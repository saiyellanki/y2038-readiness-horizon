import { useMemo, useState } from 'react'
import {
  INT32_MIN_MS,
  Y2038_MAX_MS,
  Y2038_MAX_SECONDS,
  formatUtc,
  fromDatetimeLocalUtc,
  binaryGroups,
  mysqlTimestampState,
  secondsFromMs,
  signed32View,
  toDatetimeLocalUtc,
} from '../lib/epoch'

const DAY_MS = 24 * 60 * 60 * 1000

function addUtcYears(ms: number, years: number): number {
  const date = new Date(ms)
  date.setUTCFullYear(date.getUTCFullYear() + years)
  return date.getTime()
}

export function Simulator() {
  const [ms, setMs] = useState(() => Date.now())
  const seconds = secondsFromMs(ms)
  const view = useMemo(() => signed32View(seconds), [seconds])
  const mysql = useMemo(() => mysqlTimestampState(seconds), [seconds])
  const sliderMin = Y2038_MAX_MS - 2 * DAY_MS
  const sliderMax = Y2038_MAX_MS + 2 * DAY_MS
  const sliderValue = Math.min(sliderMax, Math.max(sliderMin, ms))
  const offsetSeconds = Number(seconds - Y2038_MAX_SECONDS)

  const jump = (next: number) => setMs(next)

  return (
    <div className="stack-lg">
      <section className="hero-panel">
        <p className="eyebrow">Live epoch overflow simulator</p>
        <h2>Watch signed 32-bit time wrap</h2>
        <p className="lede">
          At <strong>2038-01-19 03:14:07 UTC</strong> the signed 32-bit counter is <code>2,147,483,647</code> (
          <code>0x7FFFFFFF</code>). One second later it becomes <code>0x80000000</code> and a signed interpretation
          jumps to <strong>1901-12-13 20:45:52 UTC</strong>.
        </p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Clock under test</h3>
          <p>All controls are interpreted as UTC, independent of the browser timezone.</p>
        </div>
        <div className="sim-controls">
          <label>
            Date and time (UTC)
            <input
              type="datetime-local"
              step={1}
              value={toDatetimeLocalUtc(ms)}
              onChange={(event) => {
                const next = fromDatetimeLocalUtc(event.target.value)
                if (next !== null) setMs(next)
              }}
            />
          </label>
          <div className="sim-readout">
            <span>Selected instant</span>
            <strong>{formatUtc(ms)}</strong>
            <code>
              epoch {seconds.toString()} · {offsetSeconds === 0 ? 'exact max' : `${offsetSeconds > 0 ? '+' : ''}${offsetSeconds}s from max`}
            </code>
          </div>
        </div>
        <label className="slider-block" htmlFor="overflow-slider">
          Timeline around the overflow (±2 days)
          <input
            id="overflow-slider"
            type="range"
            min={sliderMin}
            max={sliderMax}
            step={1000}
            value={sliderValue}
            onChange={(event) => setMs(Number(event.target.value))}
          />
        </label>
        <div className="btn-row wrap">
          <button type="button" className="ghost" onClick={() => jump(Date.now())}>
            Today
          </button>
          <button type="button" className="ghost" onClick={() => jump(Y2038_MAX_MS - 10_000)}>
            −10s
          </button>
          <button type="button" className="ghost" onClick={() => jump(Y2038_MAX_MS - 1000)}>
            −1s
          </button>
          <button type="button" onClick={() => jump(Y2038_MAX_MS)}>
            Exact Max 2,147,483,647
          </button>
          <button type="button" className="danger" onClick={() => jump(Y2038_MAX_MS + 1000)}>
            +1s Overflow
          </button>
          <button type="button" className="ghost" onClick={() => jump(addUtcYears(Y2038_MAX_MS, 1))}>
            +1 Year
          </button>
          <button type="button" className="ghost" onClick={() => jump(addUtcYears(Y2038_MAX_MS, 10))}>
            +10 Years
          </button>
        </div>
      </section>

      <section className="compare-grid">
        <article className={`compare-card ${view.overflowed ? 'bad' : 'warn'}`}>
          <p className="eyebrow">Signed 32-bit time_t</p>
          <h3>{view.overflowed ? 'Wrapped' : 'Still in range'}</h3>
          <dl>
            <div>
              <dt>True epoch seconds</dt>
              <dd>
                <code>{seconds.toString()}</code>
              </dd>
            </div>
            <div>
              <dt>Stored signed 32-bit value</dt>
              <dd>
                <code>{view.wrappedSeconds.toLocaleString('en-US')}</code>
              </dd>
            </div>
            <div>
              <dt>Hex</dt>
              <dd>
                <code>{view.hex}</code>
              </dd>
            </div>
            <div>
              <dt>Binary</dt>
              <dd>
                <code className="bits">
                  {binaryGroups(view.binary).map((group, index) => (
                    <span key={`${index}-${group}`}>{group}</span>
                  ))}
                </code>
              </dd>
            </div>
            <div>
              <dt>Interpreted date</dt>
              <dd>{view.wrappedDate}</dd>
            </div>
          </dl>
          <p>
            {view.overflowed
              ? 'The high bit flipped. Signed 32-bit time_t now reads as a 1901-era instant (or another wrapped value).'
              : `Maximum safe value is ${Y2038_MAX_SECONDS.toString()} (${formatUtc(Y2038_MAX_MS)}).`}
          </p>
        </article>

        <article className={`compare-card ${mysql.kind === 'valid' ? 'ok' : 'bad'}`}>
          <p className="eyebrow">MySQL 32-bit TIMESTAMP</p>
          <h3>
            {mysql.kind === 'valid' ? 'Accepted' : mysql.kind === 'overflow' ? 'Overflow / rejected' : 'Before range'}
          </h3>
          <dl>
            <div>
              <dt>Valid window</dt>
              <dd>1970-01-01 00:00:01 UTC → 2038-01-19 03:14:07 UTC</dd>
            </div>
            <div>
              <dt>Result</dt>
              <dd>{mysql.kind === 'valid' ? mysql.stored : mysql.kind === 'overflow' ? 'ERROR 1292 or zero date' : 'Rejected or zero date'}</dd>
            </div>
          </dl>
          <p>{mysql.kind === 'valid' ? 'The selected instant fits in a 32-bit TIMESTAMP.' : mysql.detail}</p>
        </article>

        <article className="compare-card ok">
          <p className="eyebrow">Signed 64-bit time_t</p>
          <h3>Uninterrupted</h3>
          <dl>
            <div>
              <dt>Epoch seconds</dt>
              <dd>
                <code>{seconds.toString()}</code>
              </dd>
            </div>
            <div>
              <dt>Interpreted date</dt>
              <dd>{formatUtc(ms)}</dd>
            </div>
            <div>
              <dt>Horizon</dt>
              <dd>Good for roughly 292 billion years</dd>
            </div>
          </dl>
          <p>A 64-bit signed second counter continues through 2038 with no wrap, truncation, or zero date.</p>
        </article>
      </section>

      <section className="panel note-panel">
        <h3>Reference instants</h3>
        <ul>
          <li>
            Exact max: <code>2147483647</code> = {formatUtc(Y2038_MAX_MS)} = <code>0x7FFFFFFF</code>
          </li>
          <li>
            Signed wrap target: <code>-2147483648</code> = {formatUtc(INT32_MIN_MS)} = <code>0x80000000</code>
          </li>
        </ul>
      </section>
    </div>
  )
}
