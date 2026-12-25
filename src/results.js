import { nation } from './nations.js'
import { hasTime } from './time.js'

const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]

// F1-style points by finishing position (1-based); an edited value wins
export const pointsFor = (row, position) => row.customPoints || (POINTS[position - 1] ?? 0)

// Decimal points (20.5) sum with float noise; keep two places
export const round2 = (n) => Math.round(n * 100) / 100

// A driver's entry in Cars. CarId tells apart two drivers with the same name.
export function carOf(data, row) {
  const named = (data.Cars || []).filter((c) => c.Driver?.Name === row.DriverName)
  return named.find((c) => c.CarId === row.CarId) || named[0]
}

export const lapsOf = (data, row) =>
  (data.Laps || []).filter((l) => l.DriverName === row.DriverName).length

export const fastestLap = (data) => Math.min(...data.Result.map((r) => r.BestLap).filter(hasTime))

// "rss_gtm_furiano_96_v6" -> "Gtm Furiano 96 V6". A name an admin typed is left alone.
export function carName(model = '') {
  if (!model || model.includes(' ')) return model || ''
  if (!model.includes('_') && model !== model.toLowerCase()) return model
  return model
    .replace(/^(rss|gtm|ks|ac|mod)_/i, '')
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

export const sessionName = (data) =>
  ({ QUALIFY: 'Qualifying', PRACTICE: 'Practice' })[data.Type] || 'Race'

// "Sebring - 2026 CGT3 Championship - Round Two" -> "Round Two, Sebring"
export function roundName(data) {
  const text = data.EventName?.trim() || ''
  const round = text.match(/\bround\s*#?\s*\w+/i)?.[0]
  const track = text.split(' - ')[0].trim()
  return round && track && track !== round && !track.includes(round) ? `${round}, ${track}` : text
}

// Driver, team and country totals over every RACE result. `adjustments` are manual
// corrections kept as deltas ("type:name" -> points), so later races still add on top.
export function standings(savedResults, adjustments = {}, hidden = []) {
  const totals = { driver: {}, team: {}, country: {} }
  const add = (type, name, points, extra) => {
    if (!name?.trim()) return
    const row = (totals[type][name] ??= { name, points: 0 })
    row.points += points
    // Later results win, but a blank never replaces a known team or country
    for (const key in extra) if (extra[key]) row[key] = extra[key]
  }

  for (const { data } of savedResults) {
    if (data?.Type !== 'RACE') continue
    ;(data.Result || []).forEach((row, i) => {
      const points = Number(pointsFor(row, i + 1)) || 0
      const driver = carOf(data, row)?.Driver
      add('driver', row.DriverName, points, { team: driver?.Team, nation: driver?.Nation })
      add('team', driver?.Team, points)
      add('country', byName(driver?.Nation), points, { nation: driver?.Nation })
    })
  }

  const finish = (type) =>
    Object.values(totals[type])
      .map((row) => {
        const basePoints = round2(row.points)
        const points = round2(basePoints + (adjustments[`${type}:${row.name}`] || 0))
        return { ...row, basePoints, points }
      })
      .filter((row) => !hidden.includes(`${type}:${row.name}`))
      .sort((a, b) => b.points - a.points)

  return { driver: finish('driver'), team: finish('team'), country: finish('country') }
}

const byName = (code) => nation(code)?.name
