export const path = [
  [0, 0],
  [174, 53],
  [265, -31],
  [180, -118],
  [-10, -83],
  [-157, 55],
  [-246, 100],
  [-147, 12],
  [34, -30],
  [136, 66],
  [9, 137],
  [-118, 81],
] as const
export const gap = 1040,
  first = 515,
  count = path.length * 2,
  radius = 96
export const gateZ = (index: number) => first + index * gap
export const rivalSpeed = [601, 577, 552, 535, 520]
export type Pilot = { x: number; y: number; boost: boolean; brake: boolean }
export class Race {
  x = 0
  y = 0
  vx = 0
  vy = 0
  z = 0
  speed = 0
  power = 100
  hull = 100
  time = 0
  gate = 0
  notice = ''
  flash = 0
  streak = 0
  boosting = false
  get target() {
    return path[this.gate % path.length]
  }
  get rank() {
    return 1 + rivalSpeed.filter((s) => s * this.time + 80 > this.z).length
  }
  get done() {
    return this.hull <= 0 || this.gate === count
  }
  step(dt: number, p: Pilot) {
    if (this.done) return
    this.flash = Math.max(0, this.flash - dt)
    this.time += dt
    this.boosting = p.boost && !p.brake && this.power > 0
    this.power = Math.max(0, this.power - (this.boosting ? dt * 32 : 0))
    this.speed += ((p.brake ? 274 : this.boosting ? 884 : 540) - this.speed) * (1 - Math.exp(-dt * 3.2))
    this.z += this.speed * dt
    const [x, y] = this.target
    const ease = 1 - Math.exp(-dt * 8)
    this.vx += (p.x * 264 - this.vx) * ease
    this.vy += (p.y * 236 - this.vy) * ease
    this.x = Math.max(-425, Math.min(425, this.x + this.vx * dt))
    this.y = Math.max(-300, Math.min(300, this.y + this.vy * dt))
    if (this.z < gateZ(this.gate)) return
    const distance = Math.hypot(this.x - x, this.y - y)
    this.flash = 0.75
    if (distance < radius) {
      this.streak++
      const perfect = distance < 32
      this.power = Math.min(100, this.power + (perfect ? 39 : 19))
      this.notice = perfect ? '精准穿环' : '穿环'
      if (perfect) this.hull = Math.min(100, this.hull + 5)
    } else {
      this.streak = 0
      this.hull -= 25
      this.speed *= 0.55
      this.notice = '漏环  −25%'
    }
    this.gate++
    if (this.gate === path.length) this.notice = '最后一圈'
  }
}
