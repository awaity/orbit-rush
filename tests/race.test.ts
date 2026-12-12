import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, count, courses } from '../src/game/race.ts'

for (const [level, course] of courses.entries())
  test(`gold run: ${course.name}`, () => {
    const r = new Race(level)
    let surge = false
    while (!r.done && r.time < 60) {
      const [x, y] = r.target
      r.step(1 / 60, { x: Math.sign(x - r.x), y: Math.sign(y - r.y), boost: true, brake: false })
      if (r.surge > 0) surge = true
    }
    assert.equal(r.gate, count)
    assert.equal(r.medal, '金牌')
    assert.ok(surge && r.maxStreak >= 3 && r.perfects > 10)
    assert.ok(r.hull > 0)
  })

test('two laps with steering and boost', () => {
  const race = new Race()
  for (let i = 0; i < 3600 && !race.done; i++) {
    const [x, y] = race.target
    race.step(1 / 60, { x: Math.sign(x - race.x), y: Math.sign(y - race.y), boost: true, brake: false })
  }
  assert.equal(race.gate, count)
  assert.equal(race.hull, 100)
  assert.equal(race.rank, 1)
})
test('missing gates ends race, freezes clock', () => {
  const r = new Race(),
    idle = { x: 0, y: 0, brake: false, boost: false }
  for (let i = 0; i < 1800; i++) r.step(1 / 60, idle)
  assert.equal(r.hull, 0)
  const time = r.time
  r.step(0.08, idle)
  assert.equal(r.time, time)
})
