import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, texture, type Host, type Engine } from './stage'
import { Race, count, first, radius, rivalSpeed } from './race'

export const telemetry = () => ({
  speed: 0,
  rank: 6,
  streak: 0,
  maxStreak: 0,
  perfects: 0,
  medal: '',
  gate: 1,
  lap: 1,
  time: 0,
  hull: 100,
  power: 100,
  range: first,
  boost: false,
  roll: 0,
  dx: 0,
  dy: 0,
  flash: '',
  miss: false,
  arrow: 0,
  off: false,
})
type HUD = ReturnType<typeof telemetry>
const tau = Math.PI * 2

function sign(text: string) {
  const board = document.createElement('canvas')
  board.width = 512
  board.height = 104
  const ctx = board.getContext('2d')!
  ctx.fillStyle = '#151b23'
  ctx.fillRect(0, 0, 512, 104)
  ctx.fillStyle = '#ffb571'
  ctx.fillRect(6, 8, 12, 88)
  ctx.fillRect(494, 8, 12, 88)
  ctx.fillStyle = '#fff9f4'
  ctx.font = 'bold 84px monospace'
  ctx.textAlign = 'center'
  ctx.fillText(text, 256, 82)
  const map = new T.CanvasTexture(board)
  map.colorSpace = T.SRGBColorSpace
  return new T.Mesh(new T.PlaneGeometry(65, 13), new T.MeshBasicMaterial({ map }))
}
function gates() {
  const metal: T.BufferGeometry[] = [new T.TorusGeometry(radius, 2.8, 6, 112)]
  const copper: T.BufferGeometry[] = [],
    light: T.BufferGeometry[] = []
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32
    const box = (w: number, h: number, d: number, r: number, z: number) =>
      new T.BoxGeometry(w, h, d).translate(0, r, z).rotateZ(a)
    if (i % 4 === 0) {
      metal.push(box(5.6, 23, 6, 102, 0))
      copper.push(box(7, 11, 8, 104, 0), box(2, 6, 4, 116, 0))
      light.push(box(5, 5, 1, 98, 4))
    } else metal.push(box(3, 6, 5, 96, 0))
    light.push(
      new T.TorusGeometry(94.7, 0.83, 4, 8, tau / 32 - 0.031).translate(0, 0, 2.65).rotateZ(a + 0.016),
    )
  }
  const rim = new T.Mesh(
    mergeGeometries(metal),
    new T.MeshStandardMaterial({ color: 0x493f3e, metalness: 0.45, roughness: 0.48 }),
  )
  const struts = new T.Mesh(mergeGeometries(copper), new T.MeshStandardMaterial({ color: 0xd77c4b }))
  const glow = mergeGeometries(light)
  return Array.from({ length: count }, (_, i) => {
    const group = new T.Group()
    const label = sign(`GATE ${String((i % (count / 2)) + 1).padStart(2, '0')}`)
    label.position.set(41, 94, 4)
    label.rotation.z = -0.42
    const lamps = new T.Mesh(glow, new T.MeshBasicMaterial())
    group.add(rim.clone(), struts.clone(), lamps, label)
    return { group, lamps }
  })
}

function road(scene: T.Scene) {
  const post = new T.InstancedMesh(
    new T.CylinderGeometry(3.1, 2.8, 19, 12),
    new T.MeshStandardMaterial({ color: 0x985438 }),
    (count - 1) * 8,
  )
  const lamp = new T.InstancedMesh(
    new T.CylinderGeometry(3.35, 3.35, 5, 12),
    new T.MeshBasicMaterial({ color: 0xffefd1 }),
    (count - 1) * 8,
  )
  scene.add(post, lamp)
  return (race: Race) => {
    const { path, gap, radius } = race.course
    for (let i = 0; i < count - 1; i++) {
      const [x, y] = path[i % path.length],
        [x1, y1] = path[(i + 1) % path.length]
      for (let n = 1; n < 9; n++) {
        const t = n / 9,
          bx = T.MathUtils.lerp(x, x1, t),
          by = T.MathUtils.lerp(y, y1, t),
          z = -race.gateZ(i) - gap * t
        const side = x1 > x ? 1 : -1
        const idx = i * 8 + n - 1
        post.setMatrixAt(idx, new T.Matrix4().makeTranslation(bx + side * radius, by, z))
        lamp.setMatrixAt(idx, new T.Matrix4().makeTranslation(bx + side * radius, by + 3, z))
      }
    }
    for (const mesh of [post, lamp]) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }
}

export async function space(
  host: Host,
  hud: HUD,
  stick: { x: number; y: number },
  view: { chase: boolean },
): Promise<Engine> {
  const { held, renderer, sound, reduced } = host
  const [stratos, rings, nebula, craft] = await Promise.all(
    ['stratos', 'rings', 'nebula', 'craft'].map(texture),
  )
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1, 1, 12500)
  const sky = new T.Group()
  scene.add(sky)
  const sun = new T.DirectionalLight(0xffecda, 3.1)
  sun.position.set(-2, 3, 2)
  scene.add(sun, new T.HemisphereLight(0xc2defc, 0xffc7ac, 0.68))
  const stars = new T.BufferGeometry()
  stars.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 10000 }, () =>
        new T.Vector3().randomDirection().multiplyScalar(8100).toArray(),
      ).flat(),
      3,
    ),
  )
  sky.add(
    new T.Points(
      stars,
      new T.PointsMaterial({ color: 0xc3daff, size: 13, transparent: true, opacity: 0.73 }),
    ),
  )
  const clouds = new T.Mesh(
    new T.PlaneGeometry(20500, 12000),
    new T.MeshBasicMaterial({ map: nebula, transparent: true, depthWrite: false }),
  )
  clouds.position.z = -4950
  sky.add(clouds)
  const planet = new T.Group()
  sky.add(planet)
  const world = new T.Mesh(
    new T.SphereGeometry(1435, 192, 128),
    new T.MeshLambertMaterial({ map: stratos, emissive: 0x1f4662, emissiveIntensity: 0.45 }),
  )
  planet.add(world)
  const air = new T.Mesh(
    world.geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying float edge;void main(){vec4 p=modelViewMatrix*vec4(position,1.);edge=1.-max(0.,dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying float edge;void main(){gl_FragColor=vec4(.52,.8,1.,pow(edge,3.)*.84);}`,
    }),
  )
  air.scale.setScalar(1.004)
  planet.add(air)
  planet.rotation.set(0.23, 0.22, 0.24)
  const disc = new T.RingGeometry(1730, 2820, 256, 2)
  const uv = disc.attributes.uv!,
    pos = disc.attributes.position!
  for (let i = 0; i < pos.count; i++)
    uv.setXY(i, (Math.hypot(pos.getX(i), pos.getY(i)) - 1730) / 1090, 0.5)
  const belt = new T.Mesh(disc, new T.MeshLambertMaterial({ map: rings, side: T.DoubleSide }))
  belt.rotation.x = Math.PI / 2
  planet.add(belt)
  const eclipse = new T.Group()
  sky.add(eclipse)
  eclipse.add(
    new T.Mesh(new T.SphereGeometry(330, 64, 32), new T.MeshBasicMaterial({ color: 0x000001 })),
  )
  for (const r of [335, 355, 390, 460]) {
    eclipse.add(
      new T.Mesh(
        new T.RingGeometry(330, r, 96),
        new T.MeshBasicMaterial({
          color: r < 360 ? 0xfff0df : 0xff773f,
          transparent: true,
          opacity: 7 / (r - 327),
        }),
      ),
    )
  }
  const disc2 = belt.clone()
  disc2.scale.set(0.4, 0.4, 0.4)
  disc2.rotation.x = 1.69
  eclipse.add(disc2)
  const gateset = gates()
  scene.add(...gateset.map((g) => g.group))
  const placeRoad = road(scene)
  const warpGeo = new T.BufferGeometry()
  const lines = new Float32Array(6 * 260)
  const beams = new T.BufferAttribute(lines, 3)
  warpGeo.setAttribute('position', beams)
  const warp = new T.LineSegments(
    warpGeo,
    new T.LineBasicMaterial({
      color: 0x9bdfff,
      transparent: true,
      opacity: 0.58,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  warp.frustumCulled = false
  sky.add(warp)
  const rivals = rivalSpeed.map(() => {
    const ship = new T.Sprite(new T.SpriteMaterial({ map: craft, transparent: true, alphaTest: 0.2 }))
    ship.scale.set(23, 6.8, 1)
    scene.add(ship)
    return ship
  })
  let race = new Race(),
    level = 0,
    t = 0,
    aspect = 1
  function frame(dt: number, playing: boolean) {
    if (!reduced || playing) t += dt
    const r = race,
      gate = r.gate
    const { path, gap, radius } = r.course
    const axis = (a: string, b: string) => Number(held.has(a) || held.has(b))
    if (playing) {
      r.step(dt, {
        x: clamp(stick.x + axis('KeyD', 'ArrowRight') - axis('KeyA', 'ArrowLeft'), -1, 1),
        y: clamp(stick.y + axis('KeyW', 'ArrowUp') - axis('KeyS', 'ArrowDown'), -1, 1),
        boost: held.has('Space') || held.has('ShiftLeft'),
        brake: held.has('KeyB'),
      })
      if (gate !== r.gate) r.streak ? sound.play(395, 1260, 0.47) : sound.play(310, 57, 0.83, 1, true)
      sound.air(140 + r.speed * 0.43, r.boosting ? 0.62 : 0.32)
    }
    const roll = reduced ? 0 : r.vx / 1300
    camera.position.set(r.x, r.y, -r.z)
    camera.rotation.z = roll
    camera.fov = (aspect < 0.85 ? 80 : 62) + (r.boosting && !reduced ? 7 : 0)
    const center = aspect < 0.85 ? 0.43 : 0.376
    camera.setViewOffset(aspect, 1, 0, 0.5 - center, aspect, 1)
    camera.updateMatrixWorld()
    sky.position.copy(camera.position)
    warp.visible = r.boosting && !reduced
    if (warp.visible) {
      for (let i = 0; i < 260; i++) {
        const rad = 36 + ((i * 7) % 130),
          x = rad * Math.sin(i * 2.4),
          y = rad * Math.cos(i * 2.4),
          z = -460 + ((r.z + i * 95.1) % 460)
        beams.setXYZ(i * 2, x, y, z)
        beams.setXYZ(i * 2 + 1, x, y, z - 18)
      }
      beams.needsUpdate = true
    }
    const u = (r.z / (gap * path.length) + [0, 0.38, 0.72][level]) % 1
    const transit = T.MathUtils.smoothstep(u, 0.08, 0.43) - T.MathUtils.smoothstep(u, 0.84, 1)
    planet.position.set(923 - transit * 5750 - r.x * 0.85, 228 - r.y * 0.62, -3070)
    planet.rotation.z = 0.25 + 0.15 * Math.sin(u * tau) + Math.sin(t * 0.25) * 0.012
    world.rotation.y = -2.4 + t * 0.018
    clouds.material.opacity =
      (T.MathUtils.smoothstep(u, 0.17, 0.35) - T.MathUtils.smoothstep(u, 0.51, 0.68)) * 0.99
    eclipse.position.set((0.75 - u) * 18000, -200 - r.y * 0.6, -3350)
    eclipse.rotation.z = 0.25
    gateset.forEach(({ group, lamps }, i) => {
      group.visible = i >= r.gate && i <= r.gate + 3
      lamps.material.color.set(i === r.gate ? 0xffedd7 : 0xd88052)
    })
    rivals.forEach((ship, i) => {
      const z = r.rivalZ(i)
      const index = Math.max(0, Math.ceil((z - first) / gap))
      const [x, y] = path[index % path.length],
        [px, py] = path[(index + path.length - 1) % path.length]
      const a = index ? 1 - (r.gateZ(index) - z) / gap : 1
      ship.material.rotation = Math.atan2(y - py, x - px) * 0.075
      ship.position.set(
        T.MathUtils.lerp(px, x, a) + (i - 2) * 21,
        T.MathUtils.lerp(py, y, a) - 14 + Math.sin(t * 1.8 + i * 3) * 9,
        -z,
      )
      ship.visible = z - r.z > 17 && z - r.z < 2600
    })
    const [tx, ty] = r.target,
      range = r.gateZ(r.gate) - r.z
    const target = new T.Vector3(tx, ty, -r.gateZ(r.gate)).project(camera)
    const dx = tx - r.x,
      dy = ty - r.y
    Object.assign(hud, {
      speed: Math.round(r.speed),
      streak: r.streak,
      maxStreak: r.maxStreak,
      perfects: r.perfects,
      medal: r.medal,
      hull: r.hull,
      power: Math.round(r.power),
      rank: r.rank,
      time: r.time,
      gate: (r.gate % path.length) + 1,
      lap: Math.min(2, Math.floor(r.gate / path.length) + 1),
      range: Math.ceil(range),
      boost: r.boosting,
      roll,
      dx: clamp(dx / 250, -1, 1),
      dy: clamp(dy / 250, -1, 1),
      flash: r.flash > 0 ? r.notice : '',
      miss: !r.streak,
      off:
        (Math.abs(target.x) > 0.78 || target.y > 0.72 || target.y < -0.21) &&
        Math.hypot(dx, dy) > radius,
      arrow: Math.atan2(-dy, dx) + roll,
    })
    renderer.render(scene, camera)
    if (r.done) host.end(r.hull > 0, r.time)
  }
  return {
    frame,
    reset(next) {
      race = new Race(next)
      level = next
      const { path } = race.course
      gateset.forEach(({ group }, i) => {
        const [x, y] = path[i % path.length]
        group.position.set(x, y, -race.gateZ(i))
        group.scale.setScalar(race.course.radius / radius)
      })
      placeRoad(race)
    },
    resize(a) {
      aspect = a
    },
    key(k) {
      if (k === 'KeyC') view.chase = !view.chase
    },
  }
}
