import { firstBreakLabel, computeReadiness, firstBreakYear } from '../src/lib/readiness.ts'
import { scanSource, summarize } from '../src/lib/scanner.ts'
import { SAMPLES } from '../src/lib/samples.ts'
import {
  INT32_MIN_MS,
  Y2038_MAX_MS,
  formatUtc,
  mysqlTimestampState,
  signed32View,
} from '../src/lib/epoch.ts'

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(message)
}

assert(firstBreakYear(15) === 2023, '15-year horizon should first break in 2023')
assert(
  firstBreakLabel(15, 2026) === 'Already in break horizon (started 2023)',
  '15-year contracts should already be in the break horizon in 2026',
)
assert(firstBreakYear(10) === 2028, '10-year horizon should first break in 2028')
assert(firstBreakLabel(10, 2026).includes('2028'), '10-year horizon should not yet be open in 2026')

const readiness = computeReadiness({
  selectedIds: ['mysql-timestamp', 'int32-epoch', 'linux32', 'mortgages'],
  horizonYears: 15,
  replacementYears: 10,
  now: new Date('2026-12-21T00:00:00Z'),
})
assert(readiness.alreadyInBreakHorizon, 'default scenario should already be in break horizon')
assert(readiness.score >= 0 && readiness.score <= 100, 'score must be 0-100')
assert(readiness.timeline.length === 7, 'timeline should cover 2027-2035 phases')
assert(readiness.checklist.length > 5, 'checklist should include program and stack items')

assert(formatUtc(Y2038_MAX_MS) === '2038-01-19 03:14:07 UTC', `unexpected max date ${formatUtc(Y2038_MAX_MS)}`)
assert(formatUtc(INT32_MIN_MS) === '1901-12-13 20:45:52 UTC', `unexpected wrap date ${formatUtc(INT32_MIN_MS)}`)

const maxView = signed32View(2147483647n)
assert(maxView.hex === '0x7FFFFFFF', 'max hex')
assert(!maxView.overflowed, 'max should not overflow')

const overflowView = signed32View(2147483648n)
assert(overflowView.hex === '0x80000000', 'overflow hex')
assert(overflowView.wrappedSeconds === -2147483648, 'overflow wraps to INT32_MIN')
assert(overflowView.wrappedDate === '1901-12-13 20:45:52 UTC', 'wrapped date')
assert(mysqlTimestampState(2147483647n).kind === 'valid', 'MySQL accepts max')
assert(mysqlTimestampState(2147483648n).kind === 'overflow', 'MySQL rejects +1s')

for (const sample of SAMPLES) {
  const findings = scanSource(sample.source, sample.filename)
  const summary = summarize(findings)
  assert(summary.total > 0, `${sample.id} sample should produce findings`)
  assert(summary.high > 0, `${sample.id} sample should produce a High finding`)
}

const clean = scanSource('CREATE TABLE ok (id BIGINT, created_at DATETIME NOT NULL);', 'ok.sql')
assert(
  clean.every((finding) => finding.ruleId !== 'sql-timestamp'),
  'DATETIME-only schema should not flag TIMESTAMP',
)

console.log('verify: all checks passed')
