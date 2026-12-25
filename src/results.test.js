// npm test
import assert from 'node:assert/strict'
import test from 'node:test'
import { carName, carOf, pointsFor, roundName, standings } from './results.js'
import { formatDate, formatGap, formatTime, NO_TIME } from './time.js'

test('times keep three-digit milliseconds and never show the no-lap value', () => {
  assert.equal(formatTime(71234), '1:11.234')
  assert.equal(formatTime(61001), '1:01.001')
  assert.equal(formatTime(9012), '09.012')
  assert.equal(formatTime(3715324), '61:55.324')
  assert.equal(formatTime(NO_TIME), '-')
  assert.equal(formatTime(0), '-')
  assert.equal(formatGap(0), '0:00.000')
  assert.equal(formatGap(727), '0:00.727')
  assert.equal(formatGap(-5), '-')
  assert.equal(formatDate('2026-02-16T02:32:00Z'), '16-02-2026')
  assert.equal(formatDate(undefined), '')
})

test('names', () => {
  assert.equal(carName('rss_gtm_furiano_96_v6'), 'Gtm Furiano 96 V6')
  assert.equal(carName('BMW M4 GT3'), 'BMW M4 GT3')
  assert.equal(roundName({ EventName: 'Sebring - 2026 CGT3 - Round Two' }), 'Round Two, Sebring')
  assert.equal(roundName({}), '')
})

test('standings add races only, keep edits, and fill in blank teams', () => {
  const race = (rows) => ({
    data: {
      Type: 'RACE',
      Result: rows.map(([DriverName, , , customPoints], CarId) => ({
        DriverName,
        CarId,
        customPoints
      })),
      Cars: rows.map(([Name, Team, Nation], CarId) => ({ CarId, Driver: { Name, Team, Nation } }))
    }
  })
  const saved = [
    race([
      ['Ann', '', ''],
      ['Bob', 'Red', 'GUY']
    ]),
    race([
      ['Bob', 'Red', 'GUY', '0'],
      ['Ann', 'Blue', 'JAM', '20.5']
    ]),
    { data: { ...race([['Zed', 'X', 'USA']]).data, Type: 'QUALIFY' } }
  ]
  const table = standings(saved, { 'driver:Bob': 30 }, ['team:Red'])
  assert.deepEqual(
    table.driver.map((d) => [d.name, d.points, d.team]),
    [
      ['Bob', 48, 'Red'],
      ['Ann', 45.5, 'Blue']
    ]
  )
  assert.deepEqual(
    table.team.map((t) => t.name),
    ['Blue']
  )
  assert.deepEqual(
    table.country.map((c) => [c.name, c.points]),
    [
      ['Jamaica', 20.5],
      ['Guyana', 18]
    ]
  )
  assert.equal(pointsFor({}, 11), 0)
})

test('two drivers with one name keep their own cars', () => {
  const Cars = [1, 2].map((CarId) => ({ CarId, Driver: { Name: 'Sam', Team: `T${CarId}` } }))
  assert.equal(carOf({ Cars }, { DriverName: 'Sam', CarId: 2 }).Driver.Team, 'T2')
})
