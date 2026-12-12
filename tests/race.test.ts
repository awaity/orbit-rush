import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, count } from '../src/game/race.ts'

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
