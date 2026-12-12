<script setup lang="ts">
import { reactive } from 'vue'
import {
  ArrowBigRight,
  Camera,
  ChevronsUp,
  CircleDot,
  Crosshair,
  Gauge,
  RotateCcw,
  Play,
} from '@lucide/vue'
import { useStage } from './game/stage'
import { space, telemetry } from './game/space'
import Tools from './Tools.vue'
import Level from './Level.vue'
import { courses } from './game/race'

const hud = reactive(telemetry()),
  view = reactive({ chase: false }),
  stick = reactive({ x: 0, y: 0 })
let startX = 0,
  startY = 0,
  id = -1
function release() {
  stick.x = stick.y = 0
  id = -1
}
const {
  level,
  choose,
  quality,
  resolution,
  cycleQuality,
  canvas,
  phase,
  start,
  pause,
  volume,
  expand,
  full,
  canExpand,
  muted,
  best,
  touch,
  press,
  again,
} = useStage('orbit', courses.length, (host) => space(host, hud, stick, view), release)
function drag(e: PointerEvent) {
  if (phase.value !== 'playing') return
  if (e.type === 'pointerdown') {
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    id = e.pointerId
    const rect = el.getBoundingClientRect()
    startX = el === canvas.value ? e.clientX : rect.left + rect.width / 2
    startY = el === canvas.value ? e.clientY : rect.top + rect.height / 2
  }
  if (id !== e.pointerId) return
  const x = e.clientX - startX,
    y = startY - e.clientY,
    d = Math.max(38, Math.hypot(x, y))
  stick.x = x / d
  stick.y = y / d
}
</script>
<template>
  <main :data-state="phase" :class="{ chase: view.chase }">
    <canvas
      ref="canvas"
      aria-label="星环竞速"
      @pointerdown="drag"
      @pointermove="drag"
      @lostpointercapture="release"
    />
    <img v-if="!view.chase" class="layer cockpit" src="/cockpit.webp" alt="" />
    <img
      v-else
      src="/craft.webp"
      class="craft"
      :class="{ boost: hud.boost }"
      :style="{ transform: `rotate(${hud.roll}rad)` }"
      alt=""
    />
    <Tools
      :playing="phase === 'playing'"
      v-bind="{ muted, full, canExpand, quality, resolution }"
      @quality="cycleQuality"
      @volume="volume"
      @expand="expand"
      @pause="pause"
    >
      <button title="切换视角" @click="view.chase = !view.chase"><Camera /></button>
    </Tools>
    <Level
      v-if="phase === 'ready'"
      :name="courses[level].name"
      :level="level"
      :best="best"
      @choose="choose"
      >金牌 {{ courses[level].gold }} s</Level
    >
    <div v-if="phase === 'ready'" class="launch">
      <strong>星环竞速</strong>
      <button class="primary" @click="start"><ChevronsUp />起飞</button>
      <small>2 圈 · 24 环</small>
    </div>
    <template v-else-if="phase === 'playing'">
      <Crosshair class="aim" />
      <ArrowBigRight
        v-if="hud.off"
        class="bearing"
        :style="{ transform: `rotate(${hud.arrow}rad) translateX(62px)` }"
      />
      <output v-if="hud.flash" :class="{ miss: hud.miss }">{{ hud.flash }}</output>
      <div class="dash">
        <div>
          圈 {{ hud.lap }}/2　P{{ hud.rank }}<b>{{ hud.speed }}<small> m/s</small></b
          >推进 {{ hud.power }}%
        </div>
        <div class="radar">
          <i :style="{ left: 50 + hud.dx * 42 + '%', top: 50 - hud.dy * 42 + '%' }" />
        </div>
        <div>
          环 {{ hud.gate }}/12<b>{{ hud.range }}<small> m</small></b
          >船体 {{ hud.hull }}%
        </div>
      </div>
      <time
        >{{ hud.time.toFixed(2) }} s <span v-if="hud.streak">· ×{{ hud.streak }}</span></time
      >
      <template v-if="touch">
        <button
          class="pad stick"
          aria-label="方向"
          @pointerdown="drag"
          @pointermove="drag"
          @lostpointercapture="release"
        >
          <CircleDot :style="{ transform: `translate(${stick.x * 28}px,${-stick.y * 28}px)` }" />
        </button>
        <button class="pad brake" title="减速" @pointerdown="press($event, 'KeyB')"><Gauge /></button>
        <button
          class="pad burn"
          :class="{ active: hud.boost }"
          title="推进"
          @pointerdown="press($event, 'Space')"
        >
          <ChevronsUp />
        </button>
      </template>
    </template>
    <div class="dialog" v-else>
      <h1>
        {{
          {
            loading: '正在启动',
            paused: '已暂停',
            won: `${hud.medal} · 第 ${hud.rank} 名`,
            lost: '船体损毁',
            error: '无法加载，请检查网络和 WebGL 2',
          }[phase]
        }}
      </h1>
      <p v-if="phase !== 'loading' && phase !== 'error'">
        {{ courses[level].name }}　{{ hud.time.toFixed(2) }} 秒<br />精准 {{ hud.perfects }} 环　最高连环
        {{ hud.maxStreak }}
      </p>
      <p v-if="best" class="best">最佳纪录　{{ best.toFixed(2) }} 秒</p>
      <button class="primary" v-if="phase === 'paused'" @click="start"><Play />继续</button>
      <button
        class="primary"
        v-if="phase === 'won' && level < courses.length - 1"
        @click="choose(level + 1)"
      >
        下一关
      </button>
      <button v-if="['won', 'lost', 'paused'].includes(phase)" @click="choose(level)">返回选关</button>
      <button
        v-if="phase !== 'loading' && phase !== 'error'"
        :class="{ primary: phase === 'lost' || (phase === 'won' && level === courses.length - 1) }"
        @click="again"
      >
        <RotateCcw />重新起飞
      </button>
    </div>
  </main>
</template>
<style scoped>
main {
  --accent: #ffb16f;
  --center: 37.6%;
}
.craft {
  position: absolute;
  width: min(66%, 84vh);
  left: 50%;
  translate: -50% 0;
  top: 61%;
  filter: drop-shadow(0 12px 10px #67cfff70);
}
.cockpit {
  width: max(100%, 133.333vh);
  left: 50%;
  translate: -50% 0;
  isolation: isolate;
}
time span {
  color: var(--accent);
}
@media (min-aspect-ratio: 16/10) {
  .cockpit {
    height: 110%;
    top: -3%;
  }
  main:not(.chase) .launch,
  main:not(.chase) .dash {
    top: 85.5%;
    height: 20%;
  }
}
@media (min-height: 1350px) {
  .launch > *,
  .dash > *:not(.radar),
  time,
  output {
    zoom: 1.7;
  }
}
.boost {
  filter: drop-shadow(0 28px 18px #56ceff);
}
.launch,
.dash {
  position: absolute;
  left: 50%;
  top: 80.5%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  justify-content: space-evenly;
  gap: 8px;
  width: 24.5%;
  height: 18%;
  color: #f2f6fb;
  background: #050a0ed9;
}
.launch {
  flex-direction: column;
  gap: 2px;
}
.launch strong {
  font-size: 22px;
  font-style: italic;
}
.launch small {
  color: #a7c0cf;
}
.primary {
  border-radius: 2px;
  min-width: 134px;
}
.chase .launch,
.chase .dash {
  top: auto;
  bottom: var(--b);
  transform: translate(-50%, 0);
  background: #060d17cf;
  height: auto;
  padding: 12px;
  min-width: 238px;
}
.dash {
  text-align: center;
  font: 600 14px/1.6 system-ui;
  color: #bde2f7;
  pointer-events: none;
}
.dash b {
  display: block;
  font: bold italic 29px monospace;
  color: #fff;
}
.dash small {
  font-size: 12px;
}
.radar {
  width: 29%;
  aspect-ratio: 1;
  border: 1px solid #759bb5;
  border-radius: 50%;
  position: relative;
  background: repeating-radial-gradient(circle, #60829666 0 1px, transparent 1px 25%);
}
.radar i {
  position: absolute;
  background: var(--accent);
  width: 8px;
  height: 8px;
  border-radius: 50%;
  translate: -50% -50%;
  box-shadow: 0 0 5px orange;
}
time {
  position: absolute;
  top: var(--y);
  left: var(--x);
  background: #060912bb;
  padding: 6px 12px;
  font: 600 16px monospace;
}
.aim,
.bearing,
output {
  position: absolute;
  left: 50%;
  top: var(--center);
  translate: -50% -50%;
  filter: drop-shadow(1px 1px 2px black);
  pointer-events: none;
}
.aim {
  width: 23px;
  height: 23px;
}
.bearing {
  fill: #ffac68;
  width: 30px;
  height: 30px;
}
output {
  top: 19%;
  font-weight: bold;
  color: #a0f5fc;
  background: #081320cf;
  padding: 3px 12px;
}
output.miss {
  color: #ff9356;
}
.stick {
  left: var(--x);
  width: 100px;
  height: 100px;
}
.burn {
  right: var(--x);
  color: var(--accent);
}
.brake {
  right: calc(var(--x) + 78px);
  width: 50px;
  height: 50px;
}
@media (max-width: 1000px), (max-height: 620px) {
  .launch small,
  .radar {
    display: none;
  }
  .launch strong {
    font-size: 16px;
  }
  .primary {
    padding: 6px 16px;
    min-width: 108px;
  }
  .dash {
    font-size: 11px;
    line-height: 1.2;
  }
  .dash b {
    font-size: 18px;
  }
  .dash small {
    font-size: 10px;
  }
}
@media (max-aspect-ratio: 5/6) {
  main {
    --center: 43%;
  }
  .cockpit {
    width: max(190%, 113vh);
    left: 50%;
    height: 105%;
  }
  .launch,
  .dash,
  .chase .dash,
  .chase .launch {
    top: 79%;
    bottom: auto;
    transform: translate(-50%, -50%);
    width: 64%;
    height: auto;
    min-height: 84px;
    background: #050a0ef5;
    padding: 8px;
  }
  .launch {
    min-height: 116px;
  }
  .launch strong {
    font-size: 19px;
  }
  .launch small {
    display: block;
  }
  .dash {
    font-size: 13px;
  }
  .radar {
    display: block;
    width: 54px;
  }
  .dash b {
    font-size: 22px;
  }
  .craft {
    width: 94%;
    top: 55%;
  }
  .stick {
    width: 84px;
    height: 84px;
  }
}
@media (max-height: 355px) {
  .launch strong {
    display: none;
  }
  .stick {
    width: 72px;
    height: 72px;
  }
}
</style>
