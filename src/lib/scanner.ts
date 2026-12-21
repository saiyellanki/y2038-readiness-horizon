export type Severity = 'High' | 'Medium' | 'Info'

export interface Finding {
  id: string
  ruleId: string
  line: number
  snippet: string
  severity: Severity
  title: string
  explanation: string
  fix: string
}

export interface ScanSummary {
  high: number
  medium: number
  info: number
  total: number
}

interface Rule {
  id: string
  title: string
  severity: Severity
  pattern: RegExp
  explanation: string
  fix: string
  skip?: (line: string) => boolean
}

const RULES: Rule[] = [
  {
    id: 'sql-timestamp',
    title: 'MySQL / MariaDB TIMESTAMP column',
    severity: 'High',
    pattern: /(?<!CURRENT_)(?<!LOCAL)TIMESTAMP\b(?!\s*\()/i,
    explanation:
      'MySQL TIMESTAMP is stored as a 32-bit UTC Unix time. The last representable instant is 2038-01-19 03:14:07 UTC. Later values error, truncate, or become the zero date.',
    fix: 'Change the column to DATETIME (civil time) or BIGINT Unix seconds. Update ORMs, indexes, and ETL jobs in the same change.',
    skip: (line) => /\bDATETIME\b/i.test(line) && !/\bTIMESTAMP\b/i.test(line.replace(/DATETIME/gi, '')),
  },
  {
    id: 'sql-int-epoch',
    title: '32-bit integer epoch column',
    severity: 'High',
    pattern:
      /\b(?:created|updated|deleted|expires?|expiry|epoch|unix|event|issued|logged|start|end|due)[_a-z0-9]*\b[^;\n]{0,48}\b(?:INT|INTEGER|MEDIUMINT)\b(?!\s*8)/i,
    explanation:
      'An INT / INTEGER column holding Unix seconds overflows at 2147483647 even when the column is not declared TIMESTAMP.',
    fix: 'Widen the column to BIGINT, or store a timezone-aware datetime type. Reject 32-bit epoch values in the API contract.',
  },
  {
    id: 'sql-int-epoch-alt',
    title: 'INT column named as a timestamp',
    severity: 'High',
    pattern: /\b(?:INT|INTEGER|MEDIUMINT)\b[^;\n]{0,40}\b(?:epoch|unix_?time|timestamp|expires?_at)\b/i,
    explanation: 'Schema comments or column aliases show a 32-bit integer is being used as Unix time.',
    fix: 'Use BIGINT for Unix seconds or DATETIME / TIMESTAMPTZ for calendar timestamps.',
  },
  {
    id: 'c-cast-time',
    title: 'time() cast to a 32-bit integer',
    severity: 'High',
    pattern: /\(\s*(?:int|int32_t|u?int32_t|long)\s*\)\s*(?:time|time64)?\s*\(/i,
    explanation:
      'Casting time() to int or int32_t discards the high bits. On 32-bit time_t the call itself already overflows after 2038-01-19 03:14:07 UTC; on 64-bit time_t the cast reintroduces the bug.',
    fix: 'Keep time_t or int64_t end-to-end. On 32-bit Linux, build with a time64 ABI (_TIME_BITS=64, glibc 2.34+). Never narrow the result.',
  },
  {
    id: 'c-int32-time',
    title: 'Epoch stored in int32_t',
    severity: 'High',
    pattern: /\b(?:u?int32_t|int32)\s+[A-Za-z_]\w*\s*=\s*[^;]*(?:time\s*\(|epoch|unix)/i,
    explanation: 'Assigning Unix time to int32_t makes every later comparison and serialization wrap in 2038.',
    fix: 'Use time_t, int64_t, or uint64_t for epoch seconds. Serialize with a 64-bit field.',
  },
  {
    id: 'c-time32',
    title: 'Explicit 32-bit time type',
    severity: 'High',
    pattern: /\b(?:__time32_t|time32_t|_time32|TIME_T_32)\b/,
    explanation: 'These types are signed 32-bit second counters and wrap on 2038-01-19 03:14:08 UTC.',
    fix: 'Replace with 64-bit time_t / __time64_t and rebuild dependent modules.',
  },
  {
    id: 'c-time-bits-32',
    title: 'Build forced to 32-bit time_t',
    severity: 'High',
    pattern: /_TIME_BITS\s*[= ]\s*32\b/,
    explanation: '_TIME_BITS=32 keeps the legacy 32-bit time_t ABI on platforms that can provide 64-bit time.',
    fix: 'Compile 32-bit userspace with _TIME_BITS=64 and a glibc that supports time64 (2.34+).',
  },
  {
    id: 'c-time-t-info',
    title: 'time_t usage — confirm width',
    severity: 'Info',
    pattern: /\btime_t\b/,
    explanation:
      'time_t is safe only when it is 64-bit. Classic 32-bit Linux, many RTOS images, and old Windows _time32 paths still use a signed 32-bit time_t.',
    fix: 'Assert sizeof(time_t) == 8 in tests, or migrate the ABI to 64-bit time_t before 2038.',
  },
  {
    id: 'proto-int32-epoch',
    title: 'Protobuf int32 epoch field',
    severity: 'High',
    pattern: /\bint32\s+\w*(?:time|epoch|stamp|expir|unix|deadline|ttl)\w*\s*=/i,
    explanation:
      'Protobuf int32 is a 32-bit varint. Unix seconds encoded this way cannot represent 2038-01-19 03:14:08 UTC or any later instant.',
    fix: 'Change the field to int64 (or google.protobuf.Timestamp) and bump the protocol version with a dual-read window.',
  },
  {
    id: 'proto-int32-generic-time',
    title: 'int32 field with a time-like name nearby',
    severity: 'Medium',
    pattern: /\bint32\s+[A-Za-z_]\w*\s*=\s*\d+\s*;\s*\/\/[^\n]*(?:unix|epoch|seconds since|timestamp)/i,
    explanation: 'A comment identifies this int32 field as Unix time, so the wire format inherits the 2038 ceiling.',
    fix: 'Widen the field to int64 and document the unit (seconds vs milliseconds).',
  },
  {
    id: 'js-or-zero',
    title: '32-bit bitwise truncation of epoch time',
    severity: 'High',
    pattern: /(?:Date\.now\s*\(|getTime\s*\(|epoch|unix|timestamp|seconds)[^;\n]{0,60}(?:\|\s*0|>>>\s*0)/i,
    explanation:
      'In JavaScript, `| 0` and `>>> 0` coerce a number to 32 bits. Epoch milliseconds already exceed 2^31; epoch seconds overflow that coercion in 2038. The result wraps or becomes unsigned garbage.',
    fix: 'Keep timestamps as Number (safe through year 275760 for milliseconds) or BigInt. Never apply `| 0` or `>>> 0` to time values.',
  },
  {
    id: 'js-int32array',
    title: 'Timestamp packed into Int32Array',
    severity: 'Medium',
    pattern: /\b(?:Int32Array|Uint32Array)\b[^;\n]{0,40}(?:time|epoch|stamp)|(?:time|epoch|stamp)[^;\n]{0,40}\b(?:Int32Array|Uint32Array)\b/i,
    explanation: 'Typed arrays of 32-bit integers cannot hold post-2038 Unix seconds, and millisecond epochs already overflow Int32.',
    fix: 'Use Float64Array, BigInt64Array, or two 32-bit words only if you also document a 64-bit layout.',
  },
  {
    id: 'py-struct-i',
    title: 'Python struct pack of a 32-bit epoch',
    severity: 'High',
    pattern: /struct\.pack\s*\(\s*['"][<>!=@]?[il]['"]/,
    explanation:
      "struct format 'i' is a 32-bit int. Packing time.time() or an epoch with 'i' raises or wraps once the value exceeds 2147483647. Format 'l' is 32-bit on Windows.",
    fix: "Pack epoch seconds with 'q' (int64) or encode an ISO-8601 / RFC 3339 string.",
  },
  {
    id: 'py-ctypes-int32',
    title: 'ctypes 32-bit integer used for time',
    severity: 'Medium',
    pattern: /\bctypes\.c_int32\b|\bctypes\.c_long\b/,
    explanation: 'c_int32 cannot hold post-2038 Unix seconds. c_long is 32-bit on Windows and on many 32-bit Unix ABIs.',
    fix: 'Use ctypes.c_int64 or c_longlong for epoch values exchanged with native code.',
  },
  {
    id: 'go-int32-unix',
    title: 'Go Unix time narrowed to int32',
    severity: 'High',
    pattern: /\bint32\s*\([^;\n]*(?:Unix|unix|Epoch|epoch)/,
    explanation: 'time.Time.Unix() returns int64. Converting to int32 overflows after 2147483647.',
    fix: 'Keep Unix seconds as int64. Change database and Protobuf fields to match.',
  },
  {
    id: 'java-int-epoch',
    title: 'Java epoch narrowed to int',
    severity: 'High',
    pattern: /\(\s*int\s*\)\s*[^;\n]*(?:getEpochSecond|currentTimeMillis|getTime|toEpochMilli|instant)/i,
    explanation:
      'Java Instant.getEpochSecond() is a long. Casting to int overflows in 2038. Casting milliseconds to int overflowed in 1970-era ranges and is never safe.',
    fix: 'Keep epoch values as long. Persist with BIGINT or TIMESTAMP WITH TIME ZONE, not INTEGER.',
  },
  {
    id: 'java-integer-epoch',
    title: 'Integer field used for epoch time',
    severity: 'Medium',
    pattern: /\bInteger\s+[A-Za-z_]\w*(?:epoch|timestamp|unix|expires)/i,
    explanation: 'java.lang.Integer is 32-bit. Epoch seconds stored this way fail after 2038-01-19 03:14:07 UTC.',
    fix: 'Use Long or Instant, and map persistence columns to BIGINT / timestamptz.',
  },
  {
    id: 'json-int32-max',
    title: 'JSON Schema maximum at signed 32-bit limit',
    severity: 'Medium',
    pattern: /"maximum"\s*:\s*2147483647\b/,
    explanation: 'A schema that caps a numeric field at 2147483647 will reject valid post-2038 Unix seconds.',
    fix: 'Raise the maximum to the 64-bit safe range or switch the field to a date-time string.',
  },
  {
    id: 'json-int32-format',
    title: 'JSON Schema int32 format on a time field',
    severity: 'Medium',
    pattern: /"(?:epoch|unix|timestamp|expires)[^"]*"\s*:\s*\{[^}]*"format"\s*:\s*"int32"/i,
    explanation: 'OpenAPI / JSON Schema format int32 cannot carry Unix seconds after 2038.',
    fix: 'Use format int64, or format date-time with an RFC 3339 string.',
  },
  {
    id: 'fs-nobigtime',
    title: 'Filesystem without 64-bit timestamps',
    severity: 'High',
    pattern: /\bnobigtime\b|\bext[23]\b/i,
    explanation: 'ext2, ext3, and XFS mounted without bigtime store inode times as signed 32-bit seconds.',
    fix: 'Migrate to ext4 with 64-bit timestamps or XFS with bigtime, then rewrite affected inodes.',
  },
  {
    id: 'nfsv3',
    title: 'NFSv3 32-bit time protocol',
    severity: 'Medium',
    pattern: /\bnfsv3\b|\bnfstime3\b|\bmount\s+-t\s+nfs\b/i,
    explanation: 'NFSv3 nfstime3 seconds are 32-bit. Clients and servers can disagree on post-2038 mtimes.',
    fix: 'Move shares to NFSv4.x and revalidate backup and sync tools that read mtime.',
  },
  {
    id: 'asn1-utctime',
    title: 'ASN.1 UTCTime encoding',
    severity: 'Medium',
    pattern: /\bUTCTime\b/,
    explanation:
      'UTCTime uses a two-digit year and is unsafe for 2050 and later. Combined with 32-bit time_t parsers, certificate validation can fail even earlier.',
    fix: 'Issue GeneralizedTime for new certificates and test validators with notAfter dates past 2038.',
  },
]

function snippetOf(line: string): string {
  const trimmed = line.trim()
  return trimmed.length > 180 ? `${trimmed.slice(0, 177)}...` : trimmed
}

export function scanSource(source: string, _filename = 'paste.txt'): Finding[] {
  const findings: Finding[] = []
  const lines = source.replace(/\r\n/g, '\n').split('\n')

  lines.forEach((line, index) => {
    if (!line.trim()) return
    for (const rule of RULES) {
      rule.pattern.lastIndex = 0
      if (!rule.pattern.test(line)) continue
      if (rule.skip?.(line)) continue
      findings.push({
        id: `${rule.id}-${index + 1}-${findings.length}`,
        ruleId: rule.id,
        line: index + 1,
        snippet: snippetOf(line),
        severity: rule.severity,
        title: rule.title,
        explanation: rule.explanation,
        fix: rule.fix,
      })
    }
  })

  const rank: Record<Severity, number> = { High: 0, Medium: 1, Info: 2 }
  findings.sort((a, b) => a.line - b.line || rank[a.severity] - rank[b.severity] || a.ruleId.localeCompare(b.ruleId))
  return findings
}

export function summarize(findings: Finding[]): ScanSummary {
  return findings.reduce<ScanSummary>(
    (acc, finding) => {
      acc.total += 1
      if (finding.severity === 'High') acc.high += 1
      else if (finding.severity === 'Medium') acc.medium += 1
      else acc.info += 1
      return acc
    },
    { high: 0, medium: 0, info: 0, total: 0 },
  )
}

export const ACCEPTED_EXTENSIONS = ['.sql', '.c', '.h', '.cpp', '.proto', '.py', '.js', '.ts', '.json', '.go', '.java']
