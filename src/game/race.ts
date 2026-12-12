const path = [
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
export const courses = [
  { name: '蓝环引力', gap: 1040, gold: 34, silver: 41, radius: 96, path },
  {
    name: '绯红星云',
    gap: 940,
    gold: 32,
    silver: 38,
    radius: 86,
    path: [
      [0, 0],
      [-144, 102],
      [-247, 154],
      [-160, 6],
      [-72, -136],
      [93, -194],
      [211, -61],
      [304, 98],
      [152, 187],
      [-24, 94],
      [-184, 7],
      [-100, -116],
    ],
  },
  {
    name: '暗星回旋',
    gap: 875,
    gold: 30,
    silver: 35,
    radius: 77,
    path: [
      [0, 0],
      [174, -111],
      [51, -192],
      [-125, -103],
      [-291, 34],
      [-150, 190],
      [34, 81],
      [193, 208],
      [298, 41],
      [140, -114],
      [-50, -31],
      [-169, 119],
    ],
  },
] as const
export const first = 515,
  count = path.length * 2,
  radius = 96
export const rivalSpeed = [601, 577, 552, 535, 520]
export type Pilot = { x: number; y: number; boost: boolean; brake: boolean }
export class Race {
  course: (typeof courses)[number]
  constructor(level = 0) {
    this.course = courses[level]
  }
  gateZ(index: number) {
    return first + index * this.course.gap
  }
  rivalZ(i: number) {
    return this.time * (rivalSpeed[i] + (radius - this.course.radius) * 3) + 170 + i * 49
  }
  get medal() {
    return this.time <= this.course.gold ? '金牌' : this.time <= this.course.silver ? '银牌' : '铜牌'
  }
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
  maxStreak = 0
  perfects = 0
  surge = 0
  boosting = false
  get target() {
    return this.course.path[this.gate % path.length]
  }
  get rank() {
    return 1 + rivalSpeed.filter((_, i) => this.rivalZ(i) > this.z).length
  }
  get done() {
    return this.hull <= 0 || this.gate === count
  }
  step(dt: number, p: Pilot) {
    if (this.done) return
    this.flash = Math.max(0, this.flash - dt)
    this.time += dt
    this.surge = Math.max(0, this.surge - dt)
    this.boosting = !p.brake && (this.surge > 0 || (p.boost && this.power > 0))
    this.power = Math.max(0, this.power - (this.boosting && !this.surge ? dt * 32 : 0))
    this.speed += ((p.brake ? 274 : this.boosting ? 884 : 540) - this.speed) * (1 - Math.exp(-dt * 3.2))
    this.z += this.speed * dt
    const [x, y] = this.target
    const ease = 1 - Math.exp(-dt * 8)
    this.vx += (p.x * 264 - this.vx) * ease
    this.vy += (p.y * 236 - this.vy) * ease
    this.x = Math.max(-425, Math.min(425, this.x + this.vx * dt))
    this.y = Math.max(-300, Math.min(300, this.y + this.vy * dt))
    if (this.z < this.gateZ(this.gate)) return
    const distance = Math.hypot(this.x - x, this.y - y)
    this.flash = 0.75
    if (distance < this.course.radius) {
      this.streak++
      this.maxStreak = Math.max(this.maxStreak, this.streak)
      const perfect = distance < 32
      this.power = Math.min(100, this.power + (perfect ? 39 : 19))
      this.notice = perfect ? '精准穿环' : '穿环'
      if (perfect) {
        this.perfects++
        this.hull = Math.min(100, this.hull + 5)
      }
      if (this.streak % 3 === 0) {
        this.surge = 1
        this.notice = `${this.streak} 连环 · 超频`
      }
    } else {
      this.streak = 0
      this.hull -= 25
      this.speed *= 0.55
      this.notice = '漏环  −25%'
    }
    this.gate++
    if (this.gate === path.length && this.streak) this.notice = '最后一圈'
  }
}
