export const Y2038_MAX_SECONDS = 2147483647n
export const INT32_MIN_SECONDS = -2147483648n
export const Y2038_MAX_MS = 2147483647 * 1000
export const INT32_MIN_MS = -2147483648 * 1000
export const MYSQL_TIMESTAMP_MIN_SECONDS = 1n
export const OVERFLOW_ISO = '2038-01-19T03:14:07.000Z'
export const WRAP_ISO = '1901-12-13T20:45:52.000Z'

export function toInt32(seconds: bigint): number {
  return Number(BigInt.asIntN(32, seconds))
}

export function toUint32(seconds: bigint): number {
  return Number(BigInt.asUintN(32, seconds))
}

export function hex32(value: number): string {
  return `0x${(value >>> 0).toString(16).toUpperCase().padStart(8, '0')}`
}

export function binary32(value: number): string {
  return (value >>> 0).toString(2).padStart(32, '0')
}

export function binaryGroups(bits: string): string[] {
  return bits.match(/.{1,8}/g) ?? [bits]
}

export function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0')
}

export function formatUtc(ms: number): string {
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return 'Invalid date'
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())} UTC`
}

export function toDatetimeLocalUtc(ms: number): string {
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`
}

export function fromDatetimeLocalUtc(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value)
  if (!match) return null
  const [, y, m, d, hh, mm, ss] = match
  const ms = Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss ?? '0'))
  return Number.isNaN(ms) ? null : ms
}

export function secondsFromMs(ms: number): bigint {
  return BigInt(Math.trunc(ms / 1000))
}

export function msFromSeconds(seconds: bigint): number {
  return Number(seconds) * 1000
}

export type MysqlTimestampState =
  | { kind: 'valid'; stored: string }
  | { kind: 'before-range'; detail: string }
  | { kind: 'overflow'; detail: string }

export function mysqlTimestampState(seconds: bigint): MysqlTimestampState {
  if (seconds < MYSQL_TIMESTAMP_MIN_SECONDS) {
    return {
      kind: 'before-range',
      detail:
        "MySQL TIMESTAMP starts at 1970-01-01 00:00:01 UTC. Earlier values are rejected or stored as the zero date '0000-00-00 00:00:00', depending on sql_mode.",
    }
  }
  if (seconds > Y2038_MAX_SECONDS) {
    return {
      kind: 'overflow',
      detail:
        "After 2038-01-19 03:14:07 UTC, MySQL 32-bit TIMESTAMP cannot store the value. Strict sql_mode raises ERROR 1292 (22007); non-strict modes truncate or write '0000-00-00 00:00:00'.",
    }
  }
  return { kind: 'valid', stored: formatUtc(msFromSeconds(seconds)) }
}

export interface Signed32View {
  trueSeconds: bigint
  wrappedSeconds: number
  overflowed: boolean
  hex: string
  binary: string
  wrappedDate: string
}

export function signed32View(seconds: bigint): Signed32View {
  const wrappedSeconds = toInt32(seconds)
  return {
    trueSeconds: seconds,
    wrappedSeconds,
    overflowed: seconds > Y2038_MAX_SECONDS || seconds < INT32_MIN_SECONDS,
    hex: hex32(wrappedSeconds),
    binary: binary32(wrappedSeconds),
    wrappedDate: formatUtc(wrappedSeconds * 1000),
  }
}

export function currentUtcYear(now = new Date()): number {
  return now.getUTCFullYear()
}
