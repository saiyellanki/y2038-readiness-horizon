import { currentUtcYear } from './epoch'

export const OVERFLOW_YEAR = 2038

export type RiskTier = 'Low' | 'Moderate' | 'High' | 'Critical'

export interface ExposureItem {
  id: string
  label: string
  detail: string
  weight: number
}

export interface StackCategory {
  id: string
  label: string
  summary: string
  items: ExposureItem[]
}

export interface MitigationItem {
  id: string
  label: string
  detail: string
  credit: number
}

export const STACKS: StackCategory[] = [
  {
    id: 'databases',
    label: 'Databases',
    summary: 'Schema types that silently stop at January 2038.',
    items: [
      {
        id: 'mysql-timestamp',
        label: 'MySQL / MariaDB TIMESTAMP columns',
        detail: 'TIMESTAMP is a 32-bit UTC counter with a hard ceiling of 2038-01-19 03:14:07.',
        weight: 12,
      },
      {
        id: 'int32-epoch',
        label: '32-bit integer epoch columns',
        detail: 'INT / INTEGER Unix seconds overflow even when the column is not named TIMESTAMP.',
        weight: 11,
      },
      {
        id: 'orm-int',
        label: 'ORM mappings that persist epoch as INT',
        detail: 'Application models that round-trip Instant values through 32-bit integers.',
        weight: 7,
      },
    ],
  },
  {
    id: 'os',
    label: 'Operating Systems & Runtimes',
    summary: '32-bit ABIs keep time_t signed and 32 bits wide.',
    items: [
      {
        id: 'linux32',
        label: '32-bit Linux / glibc < 2.34',
        detail: 'Pre-time64 32-bit userspace wraps clock_gettime, time(), and filesystem syscalls.',
        weight: 13,
      },
      {
        id: 'legacy-containers',
        label: 'Legacy 32-bit containers / VMs',
        detail: 'Old i386 images and compatibility VMs keep the 2038 ceiling after hosts move on.',
        weight: 9,
      },
      {
        id: 'embedded-libc',
        label: 'Vendor libc without 64-bit time_t',
        detail: 'Toolchains that still ship 32-bit time_t for 32-bit or ILP32 targets.',
        weight: 8,
      },
    ],
  },
  {
    id: 'embedded',
    label: 'Embedded, IoT & OT / Industrial',
    summary: 'Long-lived firmware often outlasts the people who shipped it.',
    items: [
      {
        id: 'rtos',
        label: 'RTOS and microcontroller firmware',
        detail: 'Bare-metal clocks and RTOS ticks frequently store seconds in int32.',
        weight: 11,
      },
      {
        id: 'plc',
        label: 'PLCs and industrial controllers',
        detail: 'Plant equipment with 10–20 year lifecycles may still be in service in 2038.',
        weight: 11,
      },
      {
        id: 'medical',
        label: 'Medical / regulated devices',
        detail: 'Certified devices cannot be patched casually and often keep original time libraries.',
        weight: 9,
      },
      {
        id: 'iot-fleet',
        label: 'Long-lived IoT fleets',
        detail: 'Field devices with constrained update paths and vendor lock-in.',
        weight: 8,
      },
    ],
  },
  {
    id: 'pki',
    label: 'PKI, Certificates & Auth',
    summary: 'Trust material and tokens that must remain valid past 2038.',
    items: [
      {
        id: 'long-certs',
        label: 'Long-lived TLS / root certificates',
        detail: 'Roots and device certs issued for 15–25 years can still be live after the overflow.',
        weight: 8,
      },
      {
        id: 'utctime',
        label: 'ASN.1 UTCTime encodings',
        detail: 'UTCTime uses a two-digit year and is unsafe for dates in 2050 and beyond; parsers on 32-bit time also fail earlier.',
        weight: 7,
      },
      {
        id: 'jwt',
        label: 'JWT / token lifetimes stored as 32-bit',
        detail: 'Expiry claims packed into int32 or 32-bit protocol fields break future-dated tokens.',
        weight: 6,
      },
    ],
  },
  {
    id: 'formats',
    label: 'File Formats & Protocols',
    summary: 'On-disk and on-wire timestamps with a 32-bit layout.',
    items: [
      {
        id: 'fs-legacy',
        label: 'ext2 / ext3 / XFS without bigtime',
        detail: 'Legacy inode timestamps are signed 32-bit seconds.',
        weight: 9,
      },
      {
        id: 'protobuf',
        label: 'Protobuf / binary protocols with int32 epoch',
        detail: 'Wire formats that encode Unix seconds as int32 cannot represent post-2038 instants.',
        weight: 8,
      },
      {
        id: 'nfsv3',
        label: 'NFSv3 and other 32-bit time protocols',
        detail: 'NFSv3 nfstime3 uses 32-bit seconds; mixed fleets keep the old contract alive.',
        weight: 6,
      },
    ],
  },
  {
    id: 'finance',
    label: 'Financial / Long-Horizon Business Logic',
    summary: 'Contracts and schedules that already name dates after 2038.',
    items: [
      {
        id: 'mortgages',
        label: 'Mortgages, bonds, and leases',
        detail: 'A 15-year instrument written in 2023 already contains post-2038 cash-flow dates.',
        weight: 10,
      },
      {
        id: 'warranties',
        label: 'Warranties and retention schedules',
        detail: 'Support windows and legal holds that extend past the overflow date.',
        weight: 6,
      },
      {
        id: 'scheduling',
        label: 'Long-range scheduling / capacity plans',
        detail: 'Batch calendars, maintenance windows, and forecast engines using 32-bit epoch math.',
        weight: 6,
      },
    ],
  },
]

export const MITIGATIONS: MitigationItem[] = [
  {
    id: 'std-64',
    label: '64-bit time standard already adopted',
    detail: 'New services persist DATETIME, TIMESTAMPTZ, or 64-bit epoch and reject 32-bit time_t.',
    credit: 8,
  },
  {
    id: 'inventory-done',
    label: 'Authoritative inventory of 32-bit time storage exists',
    detail: 'Databases, firmware, protocols, and vendor appliances are catalogued with owners.',
    credit: 6,
  },
]

export interface ChecklistItem {
  id: string
  category: string
  title: string
  detail: string
  phase: string
}

export interface TimelinePhase {
  years: string
  title: string
  items: string[]
}

export interface ScoreBreakdown {
  label: string
  delta: number
  reason: string
}

export interface ReadinessResult {
  currentYear: number
  horizonYears: number
  replacementYears: number
  firstBreakYear: number
  alreadyInBreakHorizon: boolean
  firstBreakLabel: string
  yearsUntilOverflow: number
  replacementCrossesOverflow: boolean
  score: number
  tier: RiskTier
  breakdown: ScoreBreakdown[]
  timeline: TimelinePhase[]
  checklist: ChecklistItem[]
}

const ALWAYS_CHECKLIST: ChecklistItem[] = [
  {
    id: 'gov-sponsor',
    category: 'Program',
    title: 'Name an executive owner for Y2038 readiness',
    detail: 'Give engineering, operations, and vendor management a single accountable sponsor.',
    phase: '2027',
  },
  {
    id: 'gov-standard',
    category: 'Program',
    title: 'Publish a 64-bit time standard for new work',
    detail: 'Require 64-bit epoch or timezone-aware datetime types in design reviews.',
    phase: '2027–2028',
  },
  {
    id: 'gov-test',
    category: 'Program',
    title: 'Add overflow tests at 2038-01-19 03:14:07 UTC and +1 second',
    detail: 'Exercise APIs, jobs, and UIs with clocks set past the signed 32-bit maximum.',
    phase: '2028–2030',
  },
]

const STACK_CHECKLIST: Record<string, ChecklistItem[]> = {
  'mysql-timestamp': [
    {
      id: 'db-inventory-timestamp',
      category: 'Databases',
      title: 'Inventory every MySQL / MariaDB TIMESTAMP column',
      detail: 'Include replicas, archives, and vendor schemas that still use TIMESTAMP.',
      phase: '2027',
    },
    {
      id: 'db-migrate-datetime',
      category: 'Databases',
      title: 'Migrate TIMESTAMP columns to DATETIME or BIGINT epoch',
      detail: 'Prefer DATETIME for civil time or BIGINT for Unix seconds; rebuild indexes in a maintenance window.',
      phase: '2028–2031',
    },
  ],
  'int32-epoch': [
    {
      id: 'db-int-epoch',
      category: 'Databases',
      title: 'Widen 32-bit epoch columns to BIGINT',
      detail: 'Find INT columns that store Unix seconds even when the name is created_at or expires.',
      phase: '2028–2031',
    },
  ],
  'orm-int': [
    {
      id: 'app-orm',
      category: 'Databases',
      title: 'Fix ORM and serializer mappings that coerce time to INT',
      detail: 'Confirm generated SQL and JSON contracts use 64-bit integers or ISO-8601 strings.',
      phase: '2028–2030',
    },
  ],
  linux32: [
    {
      id: 'os-rebuild',
      category: 'Operating Systems & Runtimes',
      title: 'Retire 32-bit Linux hosts and glibc older than 2.34',
      detail: 'Move remaining i386 workloads to 64-bit images with time64-capable libc.',
      phase: '2027–2030',
    },
  ],
  'legacy-containers': [
    {
      id: 'os-images',
      category: 'Operating Systems & Runtimes',
      title: 'Rebuild legacy 32-bit container images',
      detail: 'Pin base images that provide 64-bit time_t and re-run integration tests past 2038.',
      phase: '2028–2031',
    },
  ],
  'embedded-libc': [
    {
      id: 'os-toolchain',
      category: 'Operating Systems & Runtimes',
      title: 'Upgrade vendor toolchains to 64-bit time_t',
      detail: 'Require _TIME_BITS=64 or an equivalent ABI note from each runtime supplier.',
      phase: '2028–2032',
    },
  ],
  rtos: [
    {
      id: 'ot-rtos',
      category: 'Embedded, IoT & OT',
      title: 'Audit RTOS clocks and firmware time libraries',
      detail: 'Replace int32 second counters and plan field updates before devices age into 2038.',
      phase: '2027–2032',
    },
  ],
  plc: [
    {
      id: 'ot-plc',
      category: 'Embedded, IoT & OT',
      title: 'Engage PLC and controller vendors on 2038 support',
      detail: 'Collect written statements for installed controllers and schedule replacements that cross 2038.',
      phase: '2027–2033',
    },
  ],
  medical: [
    {
      id: 'ot-medical',
      category: 'Embedded, IoT & OT',
      title: 'Open a regulated-device assessment for medical equipment',
      detail: 'Coordinate change control, validation, and vendor letters for devices that cannot be patched quickly.',
      phase: '2027–2034',
    },
  ],
  'iot-fleet': [
    {
      id: 'ot-iot',
      category: 'Embedded, IoT & OT',
      title: 'Segment IoT fleets that cannot take a 64-bit time update',
      detail: 'Identify devices that must be replaced rather than patched, and fund the swap cycle.',
      phase: '2028–2034',
    },
  ],
  'long-certs': [
    {
      id: 'pki-lifetimes',
      category: 'PKI, Certificates & Auth',
      title: 'Review certificate lifetimes that extend past 2038',
      detail: 'Confirm issuance, validation, and HSM firmware accept GeneralizedTime past the overflow.',
      phase: '2027–2030',
    },
  ],
  utctime: [
    {
      id: 'pki-utctime',
      category: 'PKI, Certificates & Auth',
      title: 'Prefer ASN.1 GeneralizedTime for new certificates',
      detail: 'Stop issuing UTCTime where notAfter can land in 2050 or later, and test 32-bit parsers.',
      phase: '2028–2031',
    },
  ],
  jwt: [
    {
      id: 'pki-tokens',
      category: 'PKI, Certificates & Auth',
      title: 'Store token expiry as 64-bit NumericDate',
      detail: 'Reject int32 packing of exp / nbf / iat in gateways and mobile clients.',
      phase: '2028–2030',
    },
  ],
  'fs-legacy': [
    {
      id: 'fmt-fs',
      category: 'File Formats & Protocols',
      title: 'Migrate ext2/ext3 and XFS volumes that lack bigtime',
      detail: 'Plan filesystem conversion or replacement before inode timestamps wrap.',
      phase: '2028–2033',
    },
  ],
  protobuf: [
    {
      id: 'fmt-proto',
      category: 'File Formats & Protocols',
      title: 'Change epoch fields from int32 to int64',
      detail: 'Version Protobuf, Thrift, and custom binary protocols; keep a dual-read window.',
      phase: '2028–2032',
    },
  ],
  nfsv3: [
    {
      id: 'fmt-nfs',
      category: 'File Formats & Protocols',
      title: 'Retire NFSv3 mounts that still carry 32-bit seconds',
      detail: 'Move shared storage clients to NFSv4.x or another protocol with 64-bit time.',
      phase: '2029–2033',
    },
  ],
  mortgages: [
    {
      id: 'fin-instruments',
      category: 'Financial / Long-Horizon Logic',
      title: 'Recompute mortgages, bonds, and leases across 2038',
      detail: 'Prove cash-flow engines, day-count, and schedule generators using dates after the overflow.',
      phase: '2027–2030',
    },
  ],
  warranties: [
    {
      id: 'fin-warranty',
      category: 'Financial / Long-Horizon Logic',
      title: 'Validate warranty and retention clocks past 2038',
      detail: 'Include legal hold, support entitlement, and archival restore paths.',
      phase: '2028–2031',
    },
  ],
  scheduling: [
    {
      id: 'fin-schedule',
      category: 'Financial / Long-Horizon Logic',
      title: 'Harden long-range schedulers and forecast jobs',
      detail: 'Replace 32-bit epoch arithmetic in planners that already emit post-2038 dates.',
      phase: '2028–2031',
    },
  ],
  'std-64': [
    {
      id: 'mit-enforce',
      category: 'Program',
      title: 'Enforce the 64-bit time standard in CI and design review',
      detail: 'Fail builds that introduce TIMESTAMP, int32 epoch fields, or 32-bit time_t casts.',
      phase: '2027–2028',
    },
  ],
  'inventory-done': [
    {
      id: 'mit-owners',
      category: 'Program',
      title: 'Assign owners and due dates to every inventory row',
      detail: 'Keep the catalog current as systems are retired or replaced.',
      phase: '2027',
    },
  ],
}

export function firstBreakYear(horizonYears: number): number {
  return OVERFLOW_YEAR - horizonYears
}

export function firstBreakLabel(horizonYears: number, currentYear = currentUtcYear()): string {
  const year = firstBreakYear(horizonYears)
  if (year <= currentYear) {
    return `Already in break horizon (started ${year})`
  }
  return `First break year: ${year}`
}

export function riskTier(score: number): RiskTier {
  if (score >= 80) return 'Low'
  if (score >= 65) return 'Moderate'
  if (score >= 45) return 'High'
  return 'Critical'
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

export function buildChecklist(selectedIds: string[]): ChecklistItem[] {
  const items = [...ALWAYS_CHECKLIST]
  for (const id of selectedIds) {
    const extra = STACK_CHECKLIST[id]
    if (extra) items.push(...extra)
  }
  return items
}

export function buildTimeline(selectedIds: string[], horizonYears: number, replacementYears: number): TimelinePhase[] {
  const has = (prefix: string) => selectedIds.some((id) => id === prefix || STACKS.some((s) => s.id === prefix && s.items.some((i) => i.id === id)))
  const selected = new Set(selectedIds)
  const phases: TimelinePhase[] = [
    {
      years: '2027',
      title: 'Discover and freeze new 32-bit time',
      items: [
        'Stand up a cross-functional readiness team for engineering, security, IT/OT operations, and leadership.',
        'Ban new TIMESTAMP, INT epoch, and int32 protocol fields in design standards.',
        horizonYears >= 12
          ? `Long-horizon dates already reach back to ${firstBreakYear(horizonYears)}; treat discovery as overdue work.`
          : `Contracts and device lives first intersect 2038 in ${firstBreakYear(horizonYears)}.`,
      ],
    },
    {
      years: '2028',
      title: 'Set the 64-bit time standard',
      items: [
        'Publish encoding rules: DATETIME / TIMESTAMPTZ / int64 epoch / GeneralizedTime.',
        'Add CI checks and overflow fixtures at 2147483647 and 2147483648.',
      ],
    },
    {
      years: '2029–2030',
      title: 'Migrate data stores and application contracts',
      items: ['Dual-read old and new columns or fields until every consumer is widened.'],
    },
    {
      years: '2031–2032',
      title: 'Upgrade runtimes, images, and fielded systems',
      items: ['Retire remaining 32-bit hosts and schedule vendor firmware that cannot be patched in place.'],
    },
    {
      years: '2033',
      title: 'Cut over protocols, PKI, and shared storage',
      items: ['Finish protocol version bumps and certificate profile changes while rollback is still cheap.'],
    },
    {
      years: '2034',
      title: 'Prove long-horizon business logic',
      items: ['Replay mortgages, leases, warranties, and capacity plans with clocks set past 2038.'],
    },
    {
      years: '2035',
      title: 'Dress rehearsal and residual risk acceptance',
      items: ['Run a production-like overflow drill and record any accepted residual 32-bit islands.'],
    },
  ]

  if (has('databases') || selected.has('mysql-timestamp') || selected.has('int32-epoch') || selected.has('orm-int')) {
    phases[2].items.push('Convert MySQL TIMESTAMP and INT epoch columns; rebuild dependent indexes and ETL jobs.')
  }
  if (has('os') || selected.has('linux32') || selected.has('legacy-containers') || selected.has('embedded-libc')) {
    phases[3].items.push('Rebuild 32-bit images and confirm sizeof(time_t) == 8 on every remaining runtime.')
  }
  if (has('embedded') || selected.has('rtos') || selected.has('plc') || selected.has('medical') || selected.has('iot-fleet')) {
    phases[0].items.push('Open vendor channels for PLCs, medical devices, and IoT fleets whose replacement cycle is measured in years.')
    phases[3].items.push(
      replacementYears >= 10
        ? `A ${replacementYears}-year hardware cycle means equipment bought now can still be live in 2038 — start replacements early.`
        : 'Align firmware updates with the hardware replacement calendar so 2038 does not land mid-cycle.',
    )
  }
  if (has('pki') || selected.has('long-certs') || selected.has('utctime') || selected.has('jwt')) {
    phases[4].items.push('Reissue long-lived roots if needed and confirm validators accept post-2038 GeneralizedTime.')
  }
  if (has('formats') || selected.has('fs-legacy') || selected.has('protobuf') || selected.has('nfsv3')) {
    phases[4].items.push('Convert legacy filesystems and bump int32 epoch protocols with a documented dual-read period.')
  }
  if (has('finance') || selected.has('mortgages') || selected.has('warranties') || selected.has('scheduling')) {
    phases[1].items.push('Inventory product engines that already emit dates after 2038 and add golden tests for those schedules.')
    phases[5].items.push('Have finance and operations sign off on post-2038 cash-flow and entitlement calculations.')
  }

  return phases
}

export function computeReadiness(input: {
  selectedIds: string[]
  horizonYears: number
  replacementYears: number
  checkedIds?: string[]
  now?: Date
}): ReadinessResult {
  const currentYear = currentUtcYear(input.now)
  const horizonYears = clamp(Math.round(input.horizonYears), 1, 30)
  const replacementYears = clamp(Math.round(input.replacementYears), 1, 15)
  const selected = new Set(input.selectedIds)
  const breakdown: ScoreBreakdown[] = []
  let risk = 0

  for (const stack of STACKS) {
    for (const item of stack.items) {
      if (selected.has(item.id)) {
        risk += item.weight
        breakdown.push({
          label: item.label,
          delta: -item.weight,
          reason: item.detail,
        })
      }
    }
  }

  const breakYear = firstBreakYear(horizonYears)
  const already = breakYear <= currentYear
  if (already) {
    const yearsLate = currentYear - breakYear
    const penalty = 10 + Math.min(10, yearsLate)
    risk += penalty
    breakdown.push({
      label: 'Horizon already open',
      delta: -penalty,
      reason: `A ${horizonYears}-year future date written today lands in ${currentYear + horizonYears}. Exposure to 2038 already began in ${breakYear}.`,
    })
  } else {
    const yearsUntilBreak = breakYear - currentYear
    const penalty = yearsUntilBreak <= 2 ? 8 : yearsUntilBreak <= 5 ? 5 : 2
    risk += penalty
    breakdown.push({
      label: 'Approaching break horizon',
      delta: -penalty,
      reason: `First break year is ${breakYear}, ${yearsUntilBreak} year${yearsUntilBreak === 1 ? '' : 's'} from ${currentYear}.`,
    })
  }

  const yearsUntilOverflow = OVERFLOW_YEAR - currentYear
  const replacementCrossesOverflow = currentYear + replacementYears >= OVERFLOW_YEAR
  if (replacementCrossesOverflow) {
    risk += 8
    breakdown.push({
      label: 'Replacement cycle crosses 2038',
      delta: -8,
      reason: `A ${replacementYears}-year hardware or vendor cycle starting in ${currentYear} is still in service at the overflow.`,
    })
  } else if (replacementYears >= 8) {
    risk += 4
    breakdown.push({
      label: 'Long replacement cycle',
      delta: -4,
      reason: `A ${replacementYears}-year cycle leaves little slack before 2038.`,
    })
  }

  let credit = 0
  for (const mitigation of MITIGATIONS) {
    if (selected.has(mitigation.id)) {
      credit += mitigation.credit
      breakdown.push({
        label: mitigation.label,
        delta: mitigation.credit,
        reason: mitigation.detail,
      })
    }
  }

  const checklist = buildChecklist([...selected])
  const checked = new Set(input.checkedIds ?? [])
  const done = checklist.filter((item) => checked.has(item.id)).length
  if (checklist.length > 0 && done > 0) {
    const progressCredit = Math.round((done / checklist.length) * 10)
    credit += progressCredit
    breakdown.push({
      label: 'Checklist progress',
      delta: progressCredit,
      reason: `${done} of ${checklist.length} migration actions marked complete.`,
    })
  }

  if (breakdown.length === 0) {
    breakdown.push({
      label: 'No exposures selected',
      delta: 0,
      reason: 'Select the stack areas in use to compute a readiness score grounded in actual systems.',
    })
  }

  const score = clamp(100 - risk + credit, 0, 100)

  return {
    currentYear,
    horizonYears,
    replacementYears,
    firstBreakYear: breakYear,
    alreadyInBreakHorizon: already,
    firstBreakLabel: firstBreakLabel(horizonYears, currentYear),
    yearsUntilOverflow,
    replacementCrossesOverflow,
    score,
    tier: riskTier(score),
    breakdown,
    timeline: buildTimeline([...selected], horizonYears, replacementYears),
    checklist,
  }
}

export function defaultSelectedIds(): string[] {
  return ['mysql-timestamp', 'int32-epoch', 'linux32', 'mortgages']
}
