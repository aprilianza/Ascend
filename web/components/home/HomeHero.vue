<script setup lang="ts">
import {
  ArrowLeftRight,
  ArrowRight,
  ChevronDown,
  Search,
  X,
} from 'lucide-vue-next'
import type { Meta } from '~/types/areas'
import { BUSINESS_STATIONS, type BusinessStationId } from '~/utils/businessStations'

const settings = useAscendSettings()
const HOME_COPY = computed(() => settings.homeCopy.value)
const { fitReady, isCompact } = useDesktopFit()

const props = defineProps<{
  meta: Meta | null
  loadingMeta: boolean
  leftStation: BusinessStationId
  rightStation: BusinessStationId
  swapPulseSide?: 'left' | 'right' | 'both' | null
}>()

const leftWingMeta = computed(() => BUSINESS_STATIONS.find(s => s.id === props.leftStation) ?? BUSINESS_STATIONS[0]!)
const rightWingMeta = computed(() => BUSINESS_STATIONS.find(s => s.id === props.rightStation) ?? BUSINESS_STATIONS[5]!)

const emit = defineEmits<{
  swapWings: []
  selectStationForSide: [side: 'left' | 'right', id: BusinessStationId]
}>()

// Mobile-Only Click-to-Open Scrollable 8-Station Picker (replaces duplicate mobile bottom lineup!)
const mobilePickerSide = ref<'left' | 'right' | null>(null)

function toggleMobileStationPicker(side: 'left' | 'right') {
  mobilePickerSide.value = mobilePickerSide.value === side ? null : side
}

function pickMobileStation(id: BusinessStationId) {
  if (!mobilePickerSide.value) return
  emit('selectStationForSide', mobilePickerSide.value, id)
  mobilePickerSide.value = null
}

// =========================================================================
// 1. SYNCHRONIZED 15-SECOND ASCEND POP-UP + TREASURE-HUNT UNDERLINE LOOP
//    - 0.00s -> 2.35s: Underline draws A -> D -> X while each letter pops up in exact lock-step!
//    - 2.35s -> 13.4s: Crisp readable hold with living subtle trail pulse
//    - 13.4s -> 14.9s: Smooth draw-out retraction + subtle letter settle before repeating at 15.0s!
// =========================================================================
const CYCLE_TOTAL_MS = 15000
const EXIT_START_MS = 13400
const CALM_CYCLE_TOTAL_MS = 28000
const CALM_EXIT_START_MS = 26200

const cycleKey = ref(0)
const cyclePhase = ref<'enter' | 'exit'>('enter')
let exitTimeout: ReturnType<typeof setTimeout> | null = null
let repeatTimeout: ReturnType<typeof setTimeout> | null = null
let reducedMotion = false

function clearCycleTimers() {
  if (exitTimeout) clearTimeout(exitTimeout)
  if (repeatTimeout) clearTimeout(repeatTimeout)
  exitTimeout = null
  repeatTimeout = null
}

function scheduleNextCycle() {
  clearCycleTimers()
  if (reducedMotion) return

  const exitDelay = settings.calmMotion.value ? CALM_EXIT_START_MS : EXIT_START_MS
  const totalDelay = settings.calmMotion.value ? CALM_CYCLE_TOTAL_MS : CYCLE_TOTAL_MS

  exitTimeout = setTimeout(() => {
    cyclePhase.value = 'exit'
  }, exitDelay)

  repeatTimeout = setTimeout(() => {
    cyclePhase.value = 'enter'
    cycleKey.value++
    scheduleNextCycle()
  }, totalDelay)
}

function replayAscendCycle() {
  cyclePhase.value = 'enter'
  cycleKey.value++
  scheduleNextCycle()
}

watch(settings.calmMotion, () => {
  if (!reducedMotion) {
    cyclePhase.value = 'enter'
    scheduleNextCycle()
  }
})

// =========================================================================
// 2. CLEAN 2D STEP-RISING ASCEND WORDMARK (Synchronized with underline timing!)
// =========================================================================
const wordmarkHovered = ref(false)
const hoveredLetterIdx = ref<number | null>(null)

// Exact millisecond sync matching when the treasure comet crosses beneath each letter!
const wordmarkLetters = [
  { char: 'A', step: 0, gradPos: '8%', enterDelayMs: 240, exitDelayMs: 60 },
  { char: 'S', step: 1, gradPos: '26%', enterDelayMs: 540, exitDelayMs: 180 },
  { char: 'C', step: 2, gradPos: '44%', enterDelayMs: 850, exitDelayMs: 310 },
  { char: 'E', step: 3, gradPos: '62%', enterDelayMs: 1180, exitDelayMs: 450 },
  { char: 'N', step: 4, gradPos: '80%', enterDelayMs: 1500, exitDelayMs: 600 },
  { char: 'D', step: 5, gradPos: '98%', enterDelayMs: 1810, exitDelayMs: 750 },
]

function letterHoverStyle(idx: number) {
  if (!wordmarkHovered.value) {
    return {}
  }
  if (hoveredLetterIdx.value === null) {
    return {
      transform: `translate3d(0, ${-4 - idx * 1.1}px, 0) scale(1.015)`,
    }
  }
  const dist = Math.abs(idx - hoveredLetterIdx.value)
  const lift = Math.max(0, 14 - dist * 4.5)
  const scale = dist === 0 ? 1.065 : dist === 1 ? 1.028 : 1
  const tilt = dist === 0 ? -1.8 : idx < hoveredLetterIdx.value ? -0.8 : 0.8
  return {
    transform: `translate3d(0, -${lift}px, 0) scale(${scale}) rotate(${tilt}deg)`,
  }
}

// =========================================================================
// 3. INLINE HOVER-TRIGGERED COMING SOON TOOLTIPS (Warm Amber palette, 0px shift!)
// =========================================================================
const eateryTipVisible = ref(false)
let eateryLeaveTimer: ReturnType<typeof setTimeout> | null = null

function showEateryTip() {
  if (eateryLeaveTimer) clearTimeout(eateryLeaveTimer)
  eateryTipVisible.value = true
}

function scheduleHideEateryTip() {
  if (eateryLeaveTimer) clearTimeout(eateryLeaveTimer)
  eateryLeaveTimer = setTimeout(() => {
    eateryTipVisible.value = false
  }, 160)
}

function toggleEateryTip() {
  eateryTipVisible.value = !eateryTipVisible.value
}

const chatQuery = ref('')
const chatTipVisible = ref(false)
const hoveredChipHint = ref<string | null>(null)
let chatLeaveTimer: ReturnType<typeof setTimeout> | null = null

function showChatTip(hint?: string) {
  if (chatLeaveTimer) clearTimeout(chatLeaveTimer)
  if (hint !== undefined) hoveredChipHint.value = hint
  chatTipVisible.value = true
}

function scheduleHideChatTip() {
  if (chatLeaveTimer) clearTimeout(chatLeaveTimer)
  chatLeaveTimer = setTimeout(() => {
    chatTipVisible.value = false
    hoveredChipHint.value = null
  }, 180)
}

function selectChipPreview(chip: { prompt: string; hint: string }) {
  chatQuery.value = chip.prompt
  showChatTip(chip.hint)
}

function submitChatPreview() {
  const trimmed = chatQuery.value.trim()
  const matchedChip = HOME_COPY.value.hero.chatChips.find(c => c.prompt.toLowerCase() === trimmed.toLowerCase())
  showChatTip(
    matchedChip?.hint
    ?? settings.t(
      'Conversational map filtering launches in Phase 2. Open the live map now to inspect all 1,976 labeled areas.',
      'Pencarian peta berbasis percakapan hadir di Fase 2. Buka peta aktif sekarang untuk melihat seluruh 1.976 area berlabel.',
    ),
  )
}

// =========================================================================
// 4. MOBILE-ONLY HEADLINE FINGER-SENSOR CIRCLE CURSOR (< 768px ONLY)
//    - Small, low-opacity sensor ring inside #beranda (zero impact on Desktop!)
//    - Passive touch tracking (never blocks scrolling!) + lifts slightly above
//      fingertip so user can aim the sensor circle over hexagons & ASCEND letters
//      without pressing/clicking them.
// =========================================================================
const heroSectionRef = ref<HTMLElement | null>(null)
const backdropRef = ref<{ setTouchSensorPointer: (x: number, y: number, active: boolean) => void } | null>(null)
let wordmarkEl: HTMLElement | null = null
const letterEls: Array<HTMLElement | null> = Array.from({ length: 6 }, () => null)

function setWordmarkEl(el: unknown) {
  wordmarkEl = el instanceof HTMLElement ? el : null
}

function setLetterEl(el: unknown, idx: number) {
  letterEls[idx] = el instanceof HTMLElement ? el : null
}

const mobileSensorVisible = ref(false)
const mobileSensorX = ref(195)
const mobileSensorY = ref(148)
const mobileSensorActive = ref(false)

let sensorRafId: number | null = null
let sensorTargetX = 195
let sensorTargetY = 148
let sensorSmoothX = 195
let sensorSmoothY = 148
let sensorFingerDown = false
let lastHumanTouchMs = 0
let sensorHeroInView = true
let sensorIntersectionObs: IntersectionObserver | null = null

function isMobileSensorViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 768
}

function clampSensorToHero(x: number, y: number, rect: DOMRect): [number, number] {
  const cx = Math.max(14, Math.min(rect.width - 14, x))
  const cy = Math.max(14, Math.min(rect.height - 14, y))
  return [cx, cy]
}

function updateWordmarkFromSensor(localX: number, localY: number, heroRect: DOMRect) {
  if (!wordmarkEl) return
  const clientX = heroRect.left + localX
  const clientY = heroRect.top + localY
  const wRect = wordmarkEl.getBoundingClientRect()
  const padX = 12
  const padY = 16
  const overWordmark = clientX >= wRect.left - padX
    && clientX <= wRect.right + padX
    && clientY >= wRect.top - padY
    && clientY <= wRect.bottom + padY

  if (overWordmark) {
    wordmarkHovered.value = true
    let bestIdx = 0
    let bestDist = Infinity
    for (let i = 0; i < letterEls.length; i++) {
      const lEl = letterEls[i]
      if (!lEl) continue
      const lr = lEl.getBoundingClientRect()
      const lcx = (lr.left + lr.right) * 0.5
      const d = Math.abs(clientX - lcx)
      if (d < bestDist) {
        bestDist = d
        bestIdx = i
      }
    }
    hoveredLetterIdx.value = bestIdx
  } else if (wordmarkHovered.value) {
    wordmarkHovered.value = false
    hoveredLetterIdx.value = null
  }
}

function handleHeroTouch(e: TouchEvent) {
  if (!isMobileSensorViewport() || !heroSectionRef.value) return
  const touch = e.touches[0]
  if (!touch) return
  const rect = heroSectionRef.value.getBoundingClientRect()
  // Lift sensor circle slightly above fingertip (-28px) so thumb never obscures it
  // and user can aim over ASCEND letters & hex cells without pressing directly on them
  const [tx, ty] = clampSensorToHero(touch.clientX - rect.left, touch.clientY - rect.top - 28, rect)
  sensorTargetX = tx
  sensorTargetY = ty
  sensorFingerDown = true
  lastHumanTouchMs = performance.now()
  mobileSensorActive.value = true
  mobileSensorVisible.value = true
}

function handleHeroTouchEnd() {
  if (!isMobileSensorViewport()) return
  sensorFingerDown = false
  lastHumanTouchMs = performance.now()
}

function handleHeroPointerMove(e: PointerEvent) {
  if (!isMobileSensorViewport() || !heroSectionRef.value) return
  const rect = heroSectionRef.value.getBoundingClientRect()
  const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom
  if (!inside) return
  const yLift = e.pointerType === 'touch' ? 28 : 0
  const [tx, ty] = clampSensorToHero(e.clientX - rect.left, e.clientY - rect.top - yLift, rect)
  sensorTargetX = tx
  sensorTargetY = ty
  lastHumanTouchMs = performance.now()
  mobileSensorActive.value = true
  mobileSensorVisible.value = true
}

function tickMobileSensor(now: number) {
  sensorRafId = null
  if (!isMobileSensorViewport()) {
    if (mobileSensorVisible.value) {
      mobileSensorVisible.value = false
      mobileSensorActive.value = false
      backdropRef.value?.setTouchSensorPointer(0, 0, false)
    }
    return
  }

  if (!sensorHeroInView || !heroSectionRef.value) {
    return
  }

  const rect = heroSectionRef.value.getBoundingClientRect()
  if (rect.width > 0 && rect.height > 0) {
    const timeSinceHuman = lastHumanTouchMs > 0 ? now - lastHumanTouchMs : Infinity
    const humanRecent = sensorFingerDown || timeSinceHuman < 3800

    if (!humanRecent) {
      mobileSensorActive.value = false
      if (!reducedMotion && !settings.calmMotion.value) {
        // Gentle slow living drift softly sweeping the upper hero hex grid & brushing ASCEND
        const t = now * 0.00048
        const cx = rect.width * (0.5 + 0.34 * Math.sin(t))
        const cy = rect.height * (0.24 + 0.14 * Math.sin(t * 2 + 0.6))
        sensorTargetX = cx
        sensorTargetY = cy
      }
    }

    const lerp = sensorFingerDown ? 0.24 : humanRecent ? 0.14 : 0.06
    sensorSmoothX += (sensorTargetX - sensorSmoothX) * lerp
    sensorSmoothY += (sensorTargetY - sensorSmoothY) * lerp

    mobileSensorX.value = sensorSmoothX
    mobileSensorY.value = sensorSmoothY
    mobileSensorVisible.value = true

    backdropRef.value?.setTouchSensorPointer(sensorSmoothX, sensorSmoothY, true)
    updateWordmarkFromSensor(sensorSmoothX, sensorSmoothY, rect)
  }

  sensorRafId = window.requestAnimationFrame(tickMobileSensor)
}

function syncMobileSensorLifecycle() {
  if (isMobileSensorViewport()) {
    if (heroSectionRef.value) {
      const rect = heroSectionRef.value.getBoundingClientRect()
      if (lastHumanTouchMs === 0 && rect.width > 0 && rect.height > 0) {
        sensorTargetX = rect.width * 0.62
        sensorTargetY = rect.height * 0.22
        sensorSmoothX = sensorTargetX
        sensorSmoothY = sensorTargetY
      }
    }
    if (sensorRafId === null && sensorHeroInView) {
      sensorRafId = window.requestAnimationFrame(tickMobileSensor)
    }
  } else {
    if (sensorRafId !== null) {
      window.cancelAnimationFrame(sensorRafId)
      sensorRafId = null
    }
    mobileSensorVisible.value = false
    mobileSensorActive.value = false
    backdropRef.value?.setTouchSensorPointer(0, 0, false)
  }
}

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!reducedMotion) {
    scheduleNextCycle()
  }

  if (heroSectionRef.value && 'IntersectionObserver' in window) {
    sensorIntersectionObs = new IntersectionObserver(
      (entries) => {
        sensorHeroInView = Boolean(entries[0]?.isIntersecting)
        if (sensorHeroInView && isMobileSensorViewport() && sensorRafId === null) {
          sensorRafId = window.requestAnimationFrame(tickMobileSensor)
        }
      },
      { threshold: 0.02 },
    )
    sensorIntersectionObs.observe(heroSectionRef.value)
  }

  window.addEventListener('resize', syncMobileSensorLifecycle, { passive: true })
  window.addEventListener('keydown', handlePickerEscape)
  syncMobileSensorLifecycle()
})

function handlePickerEscape(e: KeyboardEvent) {
  if (e.key === 'Escape' && mobilePickerSide.value) {
    mobilePickerSide.value = null
  }
}

watch(mobilePickerSide, (side) => {
  if (side) {
    eateryTipVisible.value = false
    chatTipVisible.value = false
  }
})

onBeforeUnmount(() => {
  clearCycleTimers()
  if (eateryLeaveTimer) clearTimeout(eateryLeaveTimer)
  if (chatLeaveTimer) clearTimeout(chatLeaveTimer)
  if (sensorRafId !== null) window.cancelAnimationFrame(sensorRafId)
  sensorIntersectionObs?.disconnect()
  window.removeEventListener('resize', syncMobileSensorLifecycle)
  window.removeEventListener('keydown', handlePickerEscape)
})

const totalAreasFormatted = computed(() => {
  if (!props.meta) return '1,976'
  const c = props.meta.label_counts
  return (c.opportunity + c.fair + c.crowded + c.not_enough_demand).toLocaleString('en-US')
})
</script>

<template>
  <section
    id="beranda"
    ref="heroSectionRef"
    :class="fitReady && isCompact ? 'min-h-[740px] pt-24' : 'min-h-0 md:min-h-[calc(100svh-160px)] pt-20 md:pt-24'"
    class="relative w-full bg-[#050C0F] overflow-x-clip flex flex-col justify-between"
    @touchstart.passive="handleHeroTouch"
    @touchmove.passive="handleHeroTouch"
    @touchend.passive="handleHeroTouchEnd"
    @touchcancel.passive="handleHeroTouchEnd"
    @pointermove.passive="handleHeroPointerMove"
  >
    <!-- 5 FLUID 60FPS BACKDROP SCENES + SMART TEXT-DIMMING VARIED-STYLE LUHUR MINT HEX CURSOR -->
    <HomeHeroBackdrop2D ref="backdropRef" :wordmark-hovered="wordmarkHovered" />

    <!-- MOBILE-ONLY SUBTLE FINGER-SENSOR CIRCLE INDICATOR (Low opacity, small ring, strictly scoped to Hero!) -->
    <div
      v-if="mobileSensorVisible"
      class="md:hidden pointer-events-none absolute top-0 left-0 z-30 flex items-center justify-center rounded-full border transition-opacity duration-300"
      :class="
        mobileSensorActive || wordmarkHovered
          ? 'w-[20px] h-[20px] border-[#00E5A8]/65 bg-[#00E5A8]/[0.07] opacity-[0.36] shadow-[0_0_10px_rgba(0,229,168,0.2)]'
          : 'w-[18px] h-[18px] border-[#34D399]/50 bg-[#10B981]/[0.04] opacity-[0.22]'
      "
      :style="{
        transform: `translate3d(${mobileSensorX.toFixed(1)}px, ${mobileSensorY.toFixed(1)}px, 0) translate(-50%, -50%)`,
      }"
      aria-hidden="true"
    >
      <span class="w-[3.5px] h-[3.5px] rounded-full bg-[#34D399]/80" />
    </div>

    <!-- LEFT & RIGHT INTERACTIVE 3D-HEX BUYER-SELLER WINGS (Absolute on md+; mirrored cleanly inline below on < md!) -->
    <HomeHeroAscendStoryTrial
      :left-station="props.leftStation"
      :right-station="props.rightStation"
      :swap-pulse-side="props.swapPulseSide"
      @swap-wings="emit('swapWings')"
    />

    <!-- ROCK-SOLID CENTERED FOREGROUND HERO STACK (Zero layout shift!) -->
    <div class="relative z-20 mx-auto w-full max-w-frame px-4 md:px-8 flex-1 flex flex-col items-center justify-between text-center pt-2 pb-4 md:pb-6">
      <!-- TOP CLUSTER: Ornate Nusantara Filigree Eyebrow + Synced 15s ASCEND Wordmark + Treasure-Hunt Underline -->
      <div class="w-full flex flex-col items-center">
        <!-- Eyebrow flanked by glowing Nusantara botanical filigree wings -->
        <div class="inline-flex items-center justify-center gap-1.5 sm:gap-2.5 md:gap-4 font-mono text-[8.5px] sm:text-[10px] md:text-[11px] uppercase tracking-[0.07em] sm:tracking-[0.14em] md:tracking-[0.2em] text-[#34D399] max-w-full">
          <svg
            viewBox="0 0 110 34"
            class="block w-7 sm:w-16 md:w-28 h-3.5 sm:h-5 md:h-7 text-[#10B981] drop-shadow-[0_0_12px_rgba(16,185,129,0.62)] shrink-0"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M104 18 C88 18, 78 6, 56 8 C38 9, 26 24, 8 22 C18 28, 36 28, 52 21 C68 14, 84 19, 102 18 Z"
              stroke="currentColor"
              stroke-width="1.25"
              fill="rgba(16, 185, 129, 0.14)"
            />
            <path
              d="M92 17 C76 11, 58 12, 34 20 M70 11 C64 4, 52 4, 42 9 M54 22 C44 29, 30 30, 18 26 M26 19 C22 12, 16 11, 10 15"
              stroke="#00E5A8"
              stroke-width="1.05"
              stroke-linecap="round"
            />
            <circle cx="104" cy="18" r="2" fill="#00E5A8" />
          </svg>

          <span class="inline-flex items-center gap-1 sm:gap-2 whitespace-nowrap">
            <UiKawungIcon :size="13" class="text-[#00E5A8] shrink-0" />
            <span>{{ HOME_COPY.hero.eyebrow }}</span>
          </span>

          <svg
            viewBox="0 0 110 34"
            class="block w-7 sm:w-16 md:w-28 h-3.5 sm:h-5 md:h-7 text-[#10B981] drop-shadow-[0_0_12px_rgba(16,185,129,0.62)] shrink-0 -scale-x-100"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M104 18 C88 18, 78 6, 56 8 C38 9, 26 24, 8 22 C18 28, 36 28, 52 21 C68 14, 84 19, 102 18 Z"
              stroke="currentColor"
              stroke-width="1.25"
              fill="rgba(16, 185, 129, 0.14)"
            />
            <path
              d="M92 17 C76 11, 58 12, 34 20 M70 11 C64 4, 52 4, 42 9 M54 22 C44 29, 30 30, 18 26 M26 19 C22 12, 16 11, 10 15"
              stroke="#00E5A8"
              stroke-width="1.05"
              stroke-linecap="round"
            />
            <circle cx="104" cy="18" r="2" fill="#00E5A8" />
          </svg>
        </div>

        <!-- BOLD 2D STEP-RISING ASCEND WORDMARK + SYNCED 15s TREASURE-HUNT UNDERLINE LOCKED PROPORTIONALLY BELOW -->
        <div class="inline-flex flex-col items-stretch w-fit max-w-full mt-2">
          <div
            :key="`wordmark-${cycleKey}`"
            :ref="setWordmarkEl"
            class="relative inline-flex items-baseline justify-center select-none cursor-default pr-3 md:pr-12"
            :class="{ 'ascend-2d-hovered': wordmarkHovered }"
            aria-label="ASCEND"
            @mouseenter="wordmarkHovered = true"
            @mouseleave="wordmarkHovered = false; hoveredLetterIdx = null"
          >
            <div
              class="pointer-events-none absolute -inset-x-10 -inset-y-4 rounded-full blur-3xl transition-opacity duration-500 ease-signal"
              :class="wordmarkHovered ? 'opacity-90' : 'opacity-25'"
              style="background: radial-gradient(ellipse 68% 54% at 50% 52%, rgba(0, 229, 168, 0.28), rgba(16, 185, 129, 0.12) 55%, transparent 80%);"
              aria-hidden="true"
            />

            <span
              v-for="(item, idx) in wordmarkLetters"
              :key="`${item.char}-${cycleKey}`"
              :ref="(el) => setLetterEl(el, idx)"
              class="font-display font-extrabold leading-[0.86] tracking-[-0.035em]"
              :class="[
                fitReady && isCompact ? 'text-[152px]' : 'text-[clamp(50px,15.5vw,152px)]',
                cyclePhase === 'exit'
                  ? 'ascend-letter-sync-exit'
                  : cycleKey === 0
                    ? 'ascend-letter-sync-enter'
                    : 'ascend-letter-sync-reenter',
              ]"
              :style="{
                '--step-y': `${(5 - item.step) * 0.036}em`,
                '--step-delay': `${item.enterDelayMs}ms`,
                '--exit-delay': `${item.exitDelayMs}ms`,
              }"
              @mouseenter="hoveredLetterIdx = idx"
            >
              <span
                class="ascend-2d-glyph"
                :style="[
                  { '--grad-pos': item.gradPos },
                  letterHoverStyle(idx),
                ]"
              >
                {{ item.char }}
              </span>
            </span>
          </div>

          <!-- Synchronized 15-Second Repeating Treasure-Hunt Underline Locked Strictly Below ASCEND -->
          <HomeHeroTreasureRoute
            :energized="wordmarkHovered"
            :cycle-key="cycleKey"
            :cycle-phase="cyclePhase"
            @replay="replayAscendCycle"
          />
        </div>
      </div>

      <!-- MIDDLE CLUSTER: 2-Line Headline, Subtitle, Segmented Pill (Live Mint vs Coming Soon Warm Amber) -->
      <div class="w-full max-w-[980px] flex flex-col items-center mt-1 md:-mt-2">
        <h1 class="font-display font-extrabold text-ink-primary tracking-[-0.03em] leading-[1.1] md:leading-[1.08] text-[27px] sm:text-[34px] md:text-[40px] drop-shadow-[0_6px_22px_rgba(0,0,0,0.85)]">
          <span class="block md:whitespace-nowrap">{{ HOME_COPY.hero.headlineLine1 }}</span>
          <span class="block mt-0.5">
            {{ HOME_COPY.hero.headlineLine2Prefix }}
            <span class="editorial-mint font-semibold tracking-[-0.01em] text-[1.1em]">
              {{ HOME_COPY.hero.headlineLine2Accent }}
            </span>
          </span>
        </h1>

        <p class="mt-3 font-sans text-[14px] md:text-[15.5px] leading-[1.6] text-[#B8C7C4] max-w-[520px] px-1 md:px-0">
          {{ HOME_COPY.hero.subtitle }}
        </p>

        <!-- Segmented Business Type Pill (Coffee shop = Primary Mint LIVE, Eatery = Warm Amber COMING SOON) -->
        <div class="relative mt-5 inline-flex flex-col items-center max-w-full">
          <div
            class="inline-flex items-center p-1 rounded-full bg-[#0A181C]/90 border border-[#1E3B42] backdrop-blur-md shadow-[0_12px_34px_rgba(0,0,0,0.55)] max-w-full"
            role="group"
            aria-label="Choose business type"
          >
            <button
              type="button"
              class="inline-flex items-center px-3.5 md:px-5 py-2 rounded-full font-sans text-[12.5px] md:text-[13.5px] whitespace-nowrap transition-all duration-fast ease-signal bg-mint text-ink-dark font-bold shadow-[0_0_24px_rgba(16,185,129,0.5)]"
              aria-pressed="true"
              @mouseenter="eateryTipVisible = false"
            >
              {{ HOME_COPY.hero.businessCoffee }}
            </button>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 md:gap-2 px-3 md:px-4 py-2 rounded-full font-sans text-[12.5px] md:text-[13.5px] whitespace-nowrap transition-all duration-fast ease-signal"
              :class="
                eateryTipVisible
                  ? 'bg-[#191F29] text-[#E2E8F0] font-semibold'
                  : 'text-[#8C98A9] hover:text-[#CBD5E1] font-medium'
              "
              aria-describedby="eatery-coming-soon-tip"
              @mouseenter="showEateryTip"
              @mouseleave="scheduleHideEateryTip"
              @focus="showEateryTip"
              @blur="scheduleHideEateryTip"
              @click="toggleEateryTip"
            >
              <span>{{ HOME_COPY.hero.businessEatery }}</span>
              <span class="px-1.5 md:px-2 py-0.5 rounded-full border border-dashed border-signal-amber/55 bg-signal-amber/15 font-mono text-[8px] md:text-[8.5px] font-bold tracking-[0.08em] text-signal-amber uppercase whitespace-nowrap">
                {{ HOME_COPY.hero.comingSoon }}
              </span>
            </button>
          </div>

          <!-- Compact Neutral-Grey Hover/Tap Info Card Directly Underneath Eatery (0px layout shift!) -->
          <Transition
            enter-active-class="transition duration-200 ease-signal"
            enter-from-class="opacity-0 -translate-y-1 scale-[0.98]"
            enter-to-class="opacity-100 translate-y-0 scale-100"
            leave-active-class="transition duration-150 ease-signal"
            leave-from-class="opacity-100 translate-y-0 scale-100"
            leave-to-class="opacity-0 -translate-y-1 scale-[0.98]"
          >
            <div
              v-if="eateryTipVisible"
              id="eatery-coming-soon-tip"
              role="tooltip"
              class="absolute top-[calc(100%+10px)] left-1/2 -translate-x-1/2 z-40 w-[min(92vw,390px)] rounded-xl bg-[#11151C]/95 border border-[#334155]/85 backdrop-blur-md px-3.5 py-2.5 text-left shadow-[0_16px_40px_rgba(0,0,0,0.78)]"
              @mouseenter="showEateryTip"
              @mouseleave="scheduleHideEateryTip"
            >
              <span
                class="pointer-events-none absolute -top-1.5 right-14 w-2.5 h-2.5 rotate-45 bg-[#11151C] border-l border-t border-[#334155]/85"
                aria-hidden="true"
              />
              <div class="flex items-center gap-2 mb-1">
                <span class="px-1.5 py-0.5 rounded bg-signal-amber/20 border border-signal-amber/45 font-mono text-[8.5px] font-bold tracking-[0.08em] text-signal-amber uppercase">
                  {{ HOME_COPY.hero.comingSoon }}
                </span>
                <span class="font-sans text-[12px] font-semibold text-[#E2E8F0]">
                  {{ HOME_COPY.hero.eateryComingSoonTitle }}
                </span>
              </div>
              <p class="font-sans text-[11.5px] leading-relaxed text-[#94A3B8]">
                Ascend currently ships live coverage for Coffee shops across
                <span class="font-mono text-[#E2E8F0]">{{ totalAreasFormatted }}</span>
                areas. Eatery & warung mapping launches next.
              </p>
              <NuxtLink
                to="/map"
                class="mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-mint hover:text-[#34D399]"
              >
                <span>Open live Coffee shop map</span>
                <ArrowRight class="w-3 h-3" />
              </NuxtLink>
            </div>
          </Transition>
        </div>
      </div>

      <!-- BOTTOM CLUSTER: Neutral-Grey Disabled Ask Ascend Bar (only COMING SOON label stays amber) -->
      <div class="w-full max-w-[960px] flex flex-col items-center mt-5 pb-2 md:pb-3">
        <div
          class="relative w-full max-w-[650px] flex flex-col items-center"
          @mouseleave="scheduleHideChatTip"
        >
          <form
            class="relative z-10 w-full flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            @submit.prevent="submitChatPreview"
          >
            <div class="relative flex-1 min-w-0 group">
              <div class="relative h-12 rounded-full bg-[#10141B]/90 border border-[#2C3544] group-focus-within:border-[#475569] pl-3.5 md:pl-4 pr-2.5 md:pr-3 flex items-center gap-2 md:gap-2.5 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                <Search class="w-4 h-4 text-[#64748B] shrink-0" :stroke-width="2" />
                <input
                  v-model="chatQuery"
                  type="text"
                  :placeholder="HOME_COPY.hero.chatPlaceholder"
                  aria-label="Ask Ascend preview input"
                  class="flex-1 min-w-0 bg-transparent font-sans text-[13px] md:text-[13.5px] text-[#CBD5E1] placeholder:text-[#64748B] focus:outline-none"
                  @focus="showChatTip()"
                >
                <span
                  class="inline-flex shrink-0 px-2 py-0.5 rounded-full bg-signal-amber/15 border border-signal-amber/45 font-mono text-[8px] font-bold tracking-[0.08em] text-signal-amber uppercase cursor-default"
                  @mouseenter="showChatTip()"
                >
                  {{ HOME_COPY.hero.comingSoon }}
                </span>
              </div>
            </div>

            <button
              type="submit"
              class="relative h-11 sm:h-12 px-5 md:px-6 rounded-full border border-[#334155] bg-[#141922]/90 hover:bg-[#1E2532] hover:border-[#475569] text-[#94A3B8] hover:text-[#E2E8F0] shadow-[0_8px_22px_rgba(0,0,0,0.35)] transition-all duration-200 ease-signal flex flex-row sm:flex-col items-center justify-center gap-1.5 sm:gap-0 shrink-0 leading-none group cursor-pointer"
              aria-label="Preview Ask Ascend"
              aria-describedby="ask-ascend-coming-soon-tip"
              @mouseenter="showChatTip()"
              @focus="showChatTip()"
            >
              <span class="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em]">
                Explore
              </span>
              <span class="font-mono text-[8.5px] sm:text-[8px] uppercase tracking-[0.1em] text-[#64748B] group-hover:text-[#94A3B8] sm:mt-0.5">
                ({{ HOME_COPY.hero.chatSubmitLabel }})
              </span>
            </button>
          </form>

          <div class="relative z-10 mt-2.5 flex flex-wrap items-center justify-center gap-2 md:gap-2.5">
            <button
              v-for="chip in HOME_COPY.hero.chatChips"
              :key="chip.id"
              type="button"
              class="inline-flex items-center px-3 md:px-3.5 py-1.5 rounded-full border border-dashed bg-[#10141B]/80 backdrop-blur-sm font-mono text-[9px] md:text-[9.5px] tracking-[0.08em] md:tracking-[0.09em] transition-all duration-fast ease-signal cursor-pointer"
              :class="
                hoveredChipHint === chip.hint && chatTipVisible
                  ? 'border-[#64748B] text-[#E2E8F0] bg-[#1C2430]/90'
                  : 'border-[#2D3746] text-[#7D8C9F] hover:border-[#475569] hover:text-[#CBD5E1]'
              "
              @mouseenter="showChatTip(chip.hint)"
              @focus="showChatTip(chip.hint)"
              @click="selectChipPreview(chip)"
            >
              <span>{{ chip.label }}</span>
            </button>
          </div>

          <Transition
            enter-active-class="transition duration-200 ease-signal"
            enter-from-class="opacity-0 -translate-y-1 scale-[0.98]"
            enter-to-class="opacity-100 translate-y-0 scale-100"
            leave-active-class="transition duration-150 ease-signal"
            leave-from-class="opacity-100 translate-y-0 scale-100"
            leave-to-class="opacity-0 -translate-y-1 scale-[0.98]"
          >
            <div
              v-if="chatTipVisible"
              id="ask-ascend-coming-soon-tip"
              role="tooltip"
              class="absolute top-[calc(100%+8px)] left-1/2 -translate-x-1/2 z-40 w-full max-w-[540px] rounded-xl bg-[#11151C]/95 border border-[#334155]/85 backdrop-blur-md px-3.5 py-2.5 text-left shadow-[0_14px_36px_rgba(0,0,0,0.82)]"
              @mouseenter="showChatTip()"
              @mouseleave="scheduleHideChatTip"
            >
              <div class="flex items-center justify-between gap-2 mb-1">
                <span class="px-1.5 py-0.5 rounded bg-signal-amber/20 border border-signal-amber/45 font-mono text-[8px] font-bold tracking-[0.08em] text-signal-amber uppercase">
                  {{ HOME_COPY.hero.chatComingSoonBadge }}
                </span>
                <NuxtLink
                  to="/map"
                  class="inline-flex items-center gap-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.08em] text-mint hover:text-[#34D399]"
                >
                  <span>Explore live map</span>
                  <ArrowRight class="w-3 h-3" />
                </NuxtLink>
              </div>
              <p class="font-sans text-[11.5px] leading-snug text-[#94A3B8]">
                {{ hoveredChipHint ?? HOME_COPY.hero.chatComingSoonBody }}
              </p>
            </div>
          </Transition>
        </div>

        <!-- Mobile-Only Interactive 2-Box Featured 3D-Hex Wings + Click-to-Open Scrollable 8-Station Picker -->
        <div class="md:hidden mt-5 w-full max-w-[376px] space-y-2.5">
          <div class="grid grid-cols-2 gap-3">
            <button
              type="button"
              class="group relative overflow-hidden flex flex-col items-center rounded-2xl bg-[#0A161A]/80 border px-2 pt-3 pb-2.5 transition-all duration-200 cursor-pointer"
              :class="
                mobilePickerSide === 'left'
                  ? 'border-[#00E5A8] bg-[#0D2124]/90 shadow-[0_0_24px_rgba(0,229,168,0.28)]'
                  : 'border-mint/25 hover:border-mint/55'
              "
              :aria-expanded="mobilePickerSide === 'left'"
              :aria-label="`Choose left station (currently ${leftWingMeta.label})`"
              @click="toggleMobileStationPicker('left')"
            >
              <span class="absolute top-2 right-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-mint/15 border border-mint/40 font-mono text-[7.5px] font-bold tracking-[0.08em] text-[#00E5A8] uppercase">
                <span>LEFT</span>
                <ChevronDown
                  class="w-2.5 h-2.5 transition-transform duration-200"
                  :class="mobilePickerSide === 'left' ? 'rotate-180' : ''"
                />
              </span>
              <span
                v-if="props.swapPulseSide === 'left' || props.swapPulseSide === 'both'"
                :key="`m-ring-l-${props.leftStation}`"
                class="pointer-events-none absolute left-1/2 bottom-7 w-28 h-10 rounded-full border border-[#00E5A8]/80 wing-swap-ring"
                aria-hidden="true"
              />
              <div class="relative w-full h-[108px] flex items-end justify-center">
                <HomeNusantaraBusinessHexDiorama
                  :station-id="props.leftStation"
                  :highlighted="true"
                  size="wing"
                  :phase-offset="0"
                />
              </div>
              <span class="mt-1 inline-flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#00E5A8]">
                <span class="w-1.5 h-1.5 rounded-full bg-[#00E5A8]" />
                <span>{{ leftWingMeta.label }}</span>
              </span>
            </button>

            <button
              type="button"
              class="group relative overflow-hidden flex flex-col items-center rounded-2xl bg-[#0A161A]/80 border px-2 pt-3 pb-2.5 transition-all duration-200 cursor-pointer"
              :class="
                mobilePickerSide === 'right'
                  ? 'border-[#00E5A8] bg-[#0D2124]/90 shadow-[0_0_24px_rgba(0,229,168,0.28)]'
                  : 'border-mint/25 hover:border-mint/55'
              "
              :aria-expanded="mobilePickerSide === 'right'"
              :aria-label="`Choose right station (currently ${rightWingMeta.label})`"
              @click="toggleMobileStationPicker('right')"
            >
              <span class="absolute top-2 right-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-mint/15 border border-mint/40 font-mono text-[7.5px] font-bold tracking-[0.08em] text-[#00E5A8] uppercase">
                <span>RIGHT</span>
                <ChevronDown
                  class="w-2.5 h-2.5 transition-transform duration-200"
                  :class="mobilePickerSide === 'right' ? 'rotate-180' : ''"
                />
              </span>
              <span
                v-if="props.swapPulseSide === 'right' || props.swapPulseSide === 'both'"
                :key="`m-ring-r-${props.rightStation}`"
                class="pointer-events-none absolute left-1/2 bottom-7 w-28 h-10 rounded-full border border-[#00E5A8]/80 wing-swap-ring"
                aria-hidden="true"
              />
              <div class="relative w-full h-[108px] flex items-end justify-center">
                <HomeNusantaraBusinessHexDiorama
                  :station-id="props.rightStation"
                  :highlighted="true"
                  size="wing"
                  :phase-offset="2"
                />
              </div>
              <span class="mt-1 inline-flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#00E5A8]">
                <span class="w-1.5 h-1.5 rounded-full bg-[#00E5A8]" />
                <span>{{ rightWingMeta.label }}</span>
              </span>
            </button>
          </div>

          <!-- Persistent Tap Hint (0px vertical shift when floating selector opens) -->
          <p class="font-mono text-[9px] uppercase tracking-[0.14em] text-[#7A989E]">
            {{ settings.t('Tap either box to choose a business model', 'Ketuk salah satu kotak untuk pilih model usaha') }}
          </p>

          <!-- Floating Popup Overlay 8-Station Selector Box (Zero Hero background expansion!) -->
          <Transition
            enter-active-class="transition duration-200 ease-signal"
            enter-from-class="opacity-0 scale-[0.97]"
            enter-to-class="opacity-100 scale-100"
            leave-active-class="transition duration-150 ease-signal"
            leave-from-class="opacity-100 scale-100"
            leave-to-class="opacity-0 scale-[0.97]"
          >
            <div
              v-if="mobilePickerSide"
              class="md:hidden fixed inset-0 z-[75] flex items-center justify-center px-4 pt-20 pb-6 bg-[#02080A]/58 backdrop-blur-[2.5px]"
              @click.self="mobilePickerSide = null"
            >
              <div
                role="dialog"
                aria-modal="true"
                :aria-label="mobilePickerSide === 'left' ? 'Choose left business model' : 'Choose right business model'"
                class="w-full max-w-[376px] rounded-2xl bg-[#0B1519]/98 backdrop-blur-xl border border-mint/45 p-3 shadow-[0_24px_64px_rgba(0,0,0,0.9),0_0_28px_rgba(16,185,129,0.2)] text-left"
              >
                <div class="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-white/10">
                  <span class="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#00E5A8]">
                    <span class="w-1.5 h-1.5 rounded-full bg-[#00E5A8]" />
                    <span>
                      {{
                        mobilePickerSide === 'left'
                          ? settings.t('Select Left Box Model', 'Pilih Model Kotak Kiri')
                          : settings.t('Select Right Box Model', 'Pilih Model Kotak Kanan')
                      }}
                    </span>
                  </span>
                  <div class="flex items-center gap-1.5">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/[0.06] border border-white/15 font-mono text-[8.5px] uppercase tracking-[0.08em] text-[#CBD5E1] cursor-pointer"
                      @click="emit('swapWings'); mobilePickerSide = null"
                    >
                      <ArrowLeftRight class="w-2.5 h-2.5 text-mint" />
                      <span>{{ settings.t('Swap', 'Tukar') }}</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Close selector"
                      class="w-6 h-6 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-[#94A3B8] cursor-pointer"
                      @click="mobilePickerSide = null"
                    >
                      <X class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <!-- Scrollable List of All 8 Animated 3D-Hex Business Stations -->
                <div class="max-h-[min(60svh,300px)] overflow-y-auto grid grid-cols-2 gap-2 pr-0.5">
                  <button
                    v-for="(st, sIdx) in BUSINESS_STATIONS"
                    :key="`mpick-${st.id}`"
                    type="button"
                    class="relative flex flex-col items-center justify-end gap-1 py-2 px-1.5 rounded-xl border transition-all cursor-pointer"
                    :class="
                      (mobilePickerSide === 'left' && props.leftStation === st.id) || (mobilePickerSide === 'right' && props.rightStation === st.id)
                        ? 'bg-[#0F272B]/90 border-[#00E5A8]/80 shadow-[0_0_16px_rgba(0,229,168,0.18)]'
                        : props.leftStation === st.id || props.rightStation === st.id
                          ? 'bg-[#0D1E22]/70 border-mint/35'
                          : 'bg-[#081014]/80 border-white/[0.08] hover:border-mint/45'
                    "
                    @click="pickMobileStation(st.id)"
                  >
                    <span
                      v-if="props.leftStation === st.id || props.rightStation === st.id"
                      class="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-mint/15 border border-mint/45 font-mono text-[7px] font-bold tracking-[0.08em] text-[#00E5A8] uppercase"
                    >
                      {{ props.leftStation === st.id ? 'LEFT' : 'RIGHT' }}
                    </span>
                    <div class="h-[88px] w-full flex items-end justify-center">
                      <HomeNusantaraBusinessHexDiorama
                        :station-id="st.id"
                        :highlighted="props.leftStation === st.id || props.rightStation === st.id"
                        size="strip"
                        :phase-offset="sIdx"
                      />
                    </div>
                    <span class="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[#E2F7F1]">
                      {{ st.label }}
                    </span>
                    <span class="font-sans text-[9px] text-[#7D9CA2] leading-tight text-center">
                      {{ st.hint }}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </div>
  </section>
</template>
