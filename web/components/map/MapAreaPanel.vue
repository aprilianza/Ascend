<script setup lang="ts">
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Ban,
  BarChart3,
  Bike,
  Bookmark,
  BookmarkCheck,
  Calculator,
  Car,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUp,
  CircleDot,
  Coffee,
  Download,
  Equal,
  Eye,
  EyeOff,
  Footprints,
  Info,
  Layers,
  Loader2,
  LocateFixed,
  Navigation,
  Scale,
  Sparkles,
  Store,
  Tag,
  UtensilsCrossed,
  X,
} from 'lucide-vue-next'
import type { AreaFeature } from '~/types/areas'
import { factorDirection } from '~/types/areas'

import { RENT_SAMPLE } from '~/utils/rentSample'
import { MAP_LABEL_COPY, formatDistanceKm, formatExpectedCount } from '~/utils/mapPatterns'
import {
  formatRouteDistance,
  formatRouteDuration,
  type RouteResult,
  type TravelMode,
} from '~/utils/mapRouting'

const props = defineProps<{
  feature: AreaFeature
  saved: boolean
  limitReached: boolean
  storageAvailable: boolean
  distanceKm?: number | null
  hasUserLocation?: boolean
  locatingUser?: boolean
  routeVisible?: boolean
  routeLoading?: boolean
  travelMode?: TravelMode
  routesByMode?: Partial<Record<TravelMode, RouteResult>>
  mobileGuided?: boolean
}>()

const emit = defineEmits<{
  back: []
  collapse: []
  toggleShortlist: []
  openAsk: []
  requestLocation: []
  toggleRoute: []
  selectTravelMode: [mode: TravelMode]
  openAbout: []
}>()

const settings = useAscendSettings()
const briefDownloaded = ref(false)
let briefTimer: ReturnType<typeof setTimeout> | null = null

// Mobile 4-Step Progressive Sheet Navigation & Interactive "Supports" Info Popover
type MobileStepId = 1 | 2 | 3 | 4
const activeMobileStep = ref<MobileStepId>(1)
const supportsInfoOpen = ref(false)
const mobileBodyRef = ref<HTMLElement | null>(null)
const step1Ref = ref<HTMLElement | null>(null)
const step2Ref = ref<HTMLElement | null>(null)
const step3Ref = ref<HTMLElement | null>(null)
const step4Ref = ref<HTMLElement | null>(null)
const supportsInfoWrapRef = ref<HTMLElement | null>(null)
let programmaticScrollTimer: ReturnType<typeof setTimeout> | null = null
let isProgrammaticScroll = false

const mobileSteps = computed<Array<{ id: MobileStepId; label: string }>>(() => [
  { id: 1, label: settings.t('1 LABEL', '1 LABEL') },
  { id: 2, label: settings.t('2 COMPARE', '2 BANDING') },
  { id: 3, label: settings.t('3 WHY', '3 ALASAN') },
  { id: 4, label: settings.t('4 LIMITS', '4 BATAS') },
])

function scrollToMobileStep(step: MobileStepId) {
  activeMobileStep.value = step
  supportsInfoOpen.value = false
  const container = mobileBodyRef.value
  const target =
    step === 1
      ? step1Ref.value
      : step === 2
        ? step2Ref.value
        : step === 3
          ? step3Ref.value
          : step4Ref.value
  if (!container || !target) return

  isProgrammaticScroll = true
  if (programmaticScrollTimer) clearTimeout(programmaticScrollTimer)
  const offsetTop = Math.max(0, target.offsetTop - 12)
  container.scrollTo({
    top: offsetTop,
    behavior: settings.calmMotion.value ? 'auto' : 'smooth',
  })
  programmaticScrollTimer = setTimeout(() => {
    isProgrammaticScroll = false
  }, 480)
}

function onMobileBodyScroll() {
  if (isProgrammaticScroll) return
  const container = mobileBodyRef.value
  if (!container) return

  const scrollTop = container.scrollTop
  const nearBottom = scrollTop + container.clientHeight >= container.scrollHeight - 28
  if (nearBottom) {
    activeMobileStep.value = 4
    return
  }

  const probe = scrollTop + 56
  const s4 = step4Ref.value?.offsetTop ?? Infinity
  const s3 = step3Ref.value?.offsetTop ?? Infinity
  const s2 = step2Ref.value?.offsetTop ?? Infinity

  if (probe >= s4) activeMobileStep.value = 4
  else if (probe >= s3) activeMobileStep.value = 3
  else if (probe >= s2) activeMobileStep.value = 2
  else activeMobileStep.value = 1
}

function handleSupportsOutsideClick(e: MouseEvent) {
  if (!supportsInfoOpen.value) return
  const target = e.target as Node | null
  if (target && supportsInfoWrapRef.value && !supportsInfoWrapRef.value.contains(target)) {
    supportsInfoOpen.value = false
  }
}

function handleSupportsKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && supportsInfoOpen.value) {
    e.stopPropagation()
    supportsInfoOpen.value = false
  }
}

watch(
  () => props.feature.properties.h3,
  () => {
    activeMobileStep.value = 1
    supportsInfoOpen.value = false
    nextTick(() => {
      mobileBodyRef.value?.scrollTo({ top: 0, behavior: 'auto' })
    })
  },
)

onMounted(() => {
  window.addEventListener('click', handleSupportsOutsideClick)
  window.addEventListener('keydown', handleSupportsKeydown)
})

function handleDownloadBrief() {
  downloadAreaBrief(props.feature, settings.locale.value)
  briefDownloaded.value = true
  if (briefTimer) clearTimeout(briefTimer)
  briefTimer = setTimeout(() => {
    briefDownloaded.value = false
  }, 2400)
}

onBeforeUnmount(() => {
  if (briefTimer) clearTimeout(briefTimer)
  if (programmaticScrollTimer) clearTimeout(programmaticScrollTimer)
  window.removeEventListener('click', handleSupportsOutsideClick)
  window.removeEventListener('keydown', handleSupportsKeydown)
})

const travelModes = computed<Array<{ id: TravelMode; label: string; icon: typeof Footprints }>>(() => [
  { id: 'walking', label: settings.t('Walking', 'Jalan kaki'), icon: Footprints },
  { id: 'driving', label: settings.t('Driving', 'Berkendara'), icon: Car },
  { id: 'cycling', label: settings.t('Cycling', 'Sepeda'), icon: Bike },
])

const currentTravelMode = computed<TravelMode>(() => props.travelMode ?? 'walking')
const activeRoute = computed<RouteResult | null>(
  () => props.routesByMode?.[currentTravelMode.value] ?? null,
)

const p = computed(() => props.feature.properties)
const labelInfo = computed(() => MAP_LABEL_COPY[p.value.label])
const localizedLabelInfo = computed(() => settings.labelText.value[p.value.label])
const expectedFormatted = computed(() => formatExpectedCount(p.value.expected_k1))

const districtTitle = computed(() => p.value.kecamatan || settings.t('Unnamed area', 'Area tanpa nama'))
const areaSubtitle = computed(() => settings.formatAreaName(p.value.area_name))

// Scale NOW vs SUPPORTS bars proportionally on a shared visual axis
const barScaleMax = computed(() => Math.max(p.value.actual_k1, p.value.expected_k1, 1))
const actualBarPct = computed(() => {
  if (p.value.actual_k1 <= 0) return 0
  return Math.max(6, Math.min(100, (p.value.actual_k1 / barScaleMax.value) * 100))
})
const expectedBarPct = computed(() => {
  if (p.value.expected_k1 <= 0) return 0
  return Math.max(6, Math.min(100, (p.value.expected_k1 / barScaleMax.value) * 100))
})

const nowBarPatternStyle = computed(() => {
  const lbl = p.value.label
  if (lbl === 'opportunity') {
    return {
      backgroundColor: '#10B981',
      backgroundImage:
        'repeating-linear-gradient(-45deg, rgba(4, 47, 34, 0.35) 0 3px, transparent 3px 7px)',
    }
  }
  if (lbl === 'fair') {
    return {
      backgroundColor: '#F59E0B',
      backgroundImage:
        'repeating-linear-gradient(-45deg, rgba(69, 26, 3, 0.32) 0 3px, transparent 3px 7px)',
    }
  }
  if (lbl === 'crowded') {
    return {
      backgroundColor: '#EF4444',
      backgroundImage:
        'repeating-linear-gradient(45deg, rgba(69, 10, 10, 0.38) 0 3px, transparent 3px 7px)',
    }
  }
  return {
    backgroundColor: '#64748B',
    backgroundImage: 'radial-gradient(rgba(226, 232, 240, 0.35) 1px, transparent 1px)',
    backgroundSize: '5px 5px',
  }
})

// Display rule: only the sign of `effect` is used (direction). Every bar has the same
// width so the card never suggests an amount; factors are already ordered by strength.
const FACTOR_BAR_WIDTH_PCT = 80

const biggestPushText = computed(() => {
  const first = p.value.factors[0]
  if (!first) return settings.t('local neighborhood activity', 'aktivitas lingkungan sekitar')
  const txt = settings.translateFactor(first.text).trim()
  return txt.charAt(0).toLowerCase() + txt.slice(1)
})

const patternKeyText = computed(() => {
  const lbl = p.value.label
  if (lbl === 'opportunity') {
    return settings.t(
      'Opportunity = fewer shops than expected, by more than chance',
      'Peluang = lebih sedikit kedai dari perkiraan, melebihi variasi acak',
    )
  }
  if (lbl === 'fair') {
    return settings.t(
      'Fair = about as many shops as expected',
      'Seimbang = jumlah kedai sekitar daya dukung permintaan',
    )
  }
  if (lbl === 'crowded') {
    return settings.t(
      'Crowded = more shops than expected, by more than chance',
      'Padat = lebih banyak kedai dari perkiraan, melebihi variasi acak',
    )
  }
  return settings.t(
    'Not enough demand = too few people nearby',
    'Permintaan kurang = terlalu sedikit aktivitas sekitar',
  )
})

const barGapCue = computed(() => {
  const lbl = p.value.label
  if (lbl !== 'opportunity' && lbl !== 'crowded') return null
  const diff = Math.abs(actualBarPct.value - expectedBarPct.value)
  if (diff < 8) return null
  return {
    leftPct: Math.min(actualBarPct.value, expectedBarPct.value),
    widthPct: diff,
  }
})

const whatAscendDoesNotDo = computed(() => [
  { id: 'sales', label: settings.t('No sales prediction', 'Tanpa prediksi penjualan'), kind: 'ban' as const },
  { id: 'listings', label: settings.t('No listings', 'Tanpa iklan properti'), kind: 'x' as const },
  { id: 'payments', label: settings.t('No payments or accounts', 'Tanpa pembayaran atau akun'), kind: 'ban' as const },
])
</script>

<template>
  <!-- =========================================================================
       MOBILE GUIDED 4-STEP PROGRESSIVE AREA SHEET (md:hidden via mobileGuided)
       1 LABEL -> 2 COMPARE -> 3 WHY -> 4 LIMITS + Sticky Header & Action Footer
       Desktop uses the untouched v-else branch below.
       ========================================================================= -->
  <div v-if="mobileGuided" class="flex-1 flex flex-col min-h-0">
    <!-- Sticky Compact Header + 4 Step Jump Pills -->
    <div class="shrink-0 px-4 pt-0.5 pb-2.5 border-b border-white/10 bg-[#0D121A]/95 space-y-2.5">
      <!-- Row 1: Hex Identity + District + Label Badges + Actions -->
      <div class="flex items-start justify-between gap-2.5">
        <div class="flex items-start gap-2.5 min-w-0 flex-1">
          <div class="shrink-0 pt-0.5">
            <MapHexBadge :label="p.label" size="md" />
          </div>
          <div class="min-w-0 flex-1">
            <h2 class="font-editorial font-semibold text-[19px] text-ink-primary leading-tight truncate">
              {{ districtTitle }}
            </h2>
            <div class="mt-1 flex flex-wrap items-center gap-1.5">
              <span class="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">
                {{ areaSubtitle || settings.t('DISTRICT', 'KECAMATAN') }}
              </span>
              <UiLabelBadge :label="p.label" size="sm" uppercase />
              <span
                v-if="p.confidence === 'low'"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-dashed border-[#94A3B8]/65 bg-white/[0.04] font-mono text-[8.5px] font-bold uppercase tracking-[0.06em] text-[#CBD5E1]"
              >
                <AlertTriangle class="w-2.5 h-2.5 text-signal-amber shrink-0" />
                <span>{{ settings.confidenceText.value.low.title }}</span>
              </span>
              <span
                v-if="distanceKm !== null && distanceKm !== undefined"
                class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-mint/15 border border-mint/40 font-mono text-[8.5px] font-semibold text-mint"
              >
                <Navigation class="w-2.5 h-2.5" />
                <span>{{ formatDistanceKm(distanceKm) }}</span>
              </span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0 pt-0.5">
          <button
            type="button"
            :aria-label="settings.t('Download area brief (.txt)', 'Unduh ringkasan area (.txt)')"
            :title="settings.t('Download area field-check brief (.txt)', 'Unduh ringkasan survei lapangan area (.txt)')"
            class="w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer"
            :class="
              briefDownloaded
                ? 'bg-mint/15 border-mint/60 text-mint'
                : 'bg-white/[0.05] border-white/15 text-ink-secondary hover:border-mint/50 hover:text-mint'
            "
            @click="handleDownloadBrief"
          >
            <Check v-if="briefDownloaded" class="w-3.5 h-3.5" />
            <Download v-else class="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            :aria-label="settings.t('Collapse to map preview', 'Ciutkan ke pratinjau peta')"
            class="w-8 h-8 rounded-full bg-white/[0.06] border border-white/15 flex items-center justify-center text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer"
            @click="emit('collapse')"
          >
            <ChevronDown class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Row 2: 4 Interactive Step Jump Pills (1 LABEL | 2 COMPARE | 3 WHY | 4 LIMITS) -->
      <div
        role="tablist"
        :aria-label="settings.t('Area detail sections', 'Bagian detail area')"
        class="grid grid-cols-4 gap-1.5"
      >
        <button
          v-for="st in mobileSteps"
          :key="st.id"
          type="button"
          role="tab"
          :aria-selected="activeMobileStep === st.id"
          class="h-8 px-1.5 rounded-full border font-mono text-[9.5px] tracking-[0.06em] uppercase transition-all cursor-pointer truncate flex items-center justify-center"
          :class="
            activeMobileStep === st.id
              ? 'bg-mint border-mint text-[#071510] font-bold shadow-[0_0_14px_rgba(16,185,129,0.28)]'
              : 'bg-white/[0.03] border-white/15 text-ink-secondary hover:border-mint/45'
          "
          @click="scrollToMobileStep(st.id)"
        >
          {{ st.label }}
        </button>
      </div>
    </div>

    <!-- Scrollable 4-Step Progressive Body with Left Vertical Emerald Rail -->
    <div
      ref="mobileBodyRef"
      class="flex-1 overflow-y-auto px-4 py-4 space-y-5 relative"
      @scroll.passive="onMobileBodyScroll"
    >
      <!-- Prominent Low-Confidence Honest Banner (Top of Body When Applicable) -->
      <div
        v-if="p.confidence === 'low'"
        class="rounded-xl bg-signal-amber/10 border border-signal-amber/50 px-3.5 py-2.5 flex items-start gap-2.5"
      >
        <AlertTriangle class="w-4 h-4 text-signal-amber shrink-0 mt-0.5" :stroke-width="2" />
        <p class="font-sans text-[12px] leading-[1.5] text-[#FDE68A]">
          {{ settings.confidenceText.value.low.note }}
        </p>
      </div>

      <!-- Stepper Container with Continuous Left Emerald Rail -->
      <div class="relative space-y-6">
        <!-- Vertical Dotted/Solid Emerald Stepper Rail -->
        <span
          class="pointer-events-none absolute left-[11px] top-3 bottom-4 w-px border-l border-dashed border-mint/40"
          aria-hidden="true"
        />

        <!-- ==================== STEP 1: LABEL ==================== -->
        <section ref="step1Ref" class="relative pl-9 space-y-3">
          <!-- Hex Stepper Node 1 -->
          <button
            type="button"
            :aria-label="mobileSteps[0].label"
            class="absolute left-0 top-0 w-6 h-6 flex items-center justify-center cursor-pointer"
            @click="scrollToMobileStep(1)"
          >
            <svg viewBox="0 0 24 24" class="w-6 h-6" aria-hidden="true">
              <polygon
                points="12,1 22,6.5 22,17.5 12,23 2,17.5 2,6.5"
                :fill="activeMobileStep >= 1 ? '#10B981' : '#121822'"
                :stroke="activeMobileStep >= 1 ? '#34D399' : '#334155'"
                stroke-width="1.3"
              />
            </svg>
            <Check
              v-if="activeMobileStep > 1"
              class="w-3 h-3 text-[#06241B] absolute"
              :stroke-width="3"
            />
            <span
              v-else
              class="absolute font-mono text-[10px] font-bold leading-none"
              :class="activeMobileStep === 1 ? 'text-[#06241B]' : 'text-ink-muted'"
            >
              1
            </span>
          </button>

          <!-- Label Eyebrow & Exact Description -->
          <div class="space-y-2">
            <p class="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-muted">
              <Coffee class="w-3.5 h-3.5 shrink-0" :style="{ color: labelInfo.color }" />
              <span>{{ settings.t('COFFEE SHOP · LABEL FOR THIS AREA', 'KEDAI KOPI · LABEL AREA INI') }}</span>
            </p>

            <p class="font-sans text-[14px] leading-[1.55] text-ink-secondary">
              <template v-if="settings.isId.value">
                {{ localizedLabelInfo.headlineDescription }}
              </template>
              <template v-else-if="p.label === 'opportunity'">
                <strong class="font-semibold text-ink-primary">Fewer</strong>
                coffee shops than demand here typically supports.
              </template>
              <template v-else-if="p.label === 'fair'">
                Coffee shops here are
                <strong class="font-semibold text-ink-primary">about what</strong>
                demand typically supports.
              </template>
              <template v-else-if="p.label === 'crowded'">
                <strong class="font-semibold text-ink-primary">More</strong>
                coffee shops than demand here typically supports.
              </template>
              <template v-else>
                <strong class="font-semibold text-ink-primary">Too few</strong>
                people nearby for a coffee shop to be sure of steady custom.
              </template>
            </p>

            <!-- Colorblind-Safe Pattern Swatch Key (Color + Pattern + Icon + Meaning) -->
            <div class="rounded-xl bg-[#0B0F16]/85 border border-white/[0.08] px-3 py-2 flex items-center gap-2.5">
              <span
                class="w-10 h-6 rounded-[6px] border border-white/20 flex items-center justify-center shrink-0"
                :style="nowBarPatternStyle"
                aria-hidden="true"
              >
                <ChevronsUp v-if="p.label === 'opportunity'" class="w-3.5 h-3.5 text-[#042F22]" :stroke-width="2.6" />
                <Equal v-else-if="p.label === 'fair'" class="w-3.5 h-3.5 text-[#451A03]" :stroke-width="2.6" />
                <Layers v-else-if="p.label === 'crowded'" class="w-3.5 h-3.5 text-[#450A0A]" :stroke-width="2.4" />
                <CircleDot v-else class="w-3 h-3 text-[#E2E8F0]" :stroke-width="2.4" />
              </span>
              <p class="font-sans text-[11.5px] leading-snug text-ink-secondary">
                {{ patternKeyText }}
              </p>
            </div>

            <p
              v-if="localizedLabelInfo.extraHint"
              class="font-sans text-[11.5px] leading-[1.5] text-ink-muted"
            >
              {{ localizedLabelInfo.extraHint }}
            </p>
          </div>

          <!-- Compact Live Route & Reach Card (Preserves Full Existing Routing Capability) -->
          <div class="rounded-xl bg-[#0B0F16]/80 border border-white/[0.08] p-3 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <p class="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.13em] text-mint">
                <Navigation class="w-3 h-3 text-mint" />
                <span>{{ settings.t('HOW TO GET HERE', 'RUTE & JANGKAUAN') }}</span>
              </p>
              <span
                v-if="hasUserLocation && activeRoute"
                class="font-mono text-[8.5px] uppercase tracking-[0.1em] text-ink-muted"
              >
                {{ activeRoute.source === 'osrm' ? settings.t('LIVE STREETS', 'JALAN LANGSUNG') : settings.t('ESTIMATED', 'PERKIRAAN') }}
              </span>
            </div>

            <button
              v-if="!hasUserLocation"
              type="button"
              class="w-full h-10 px-3.5 rounded-full bg-[#152028] hover:bg-[#192A2D] border border-mint/45 hover:border-mint text-ink-primary font-sans text-[12px] font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              @click="emit('requestLocation')"
            >
              <Loader2 v-if="locatingUser" class="w-3.5 h-3.5 text-mint animate-spin" />
              <LocateFixed v-else class="w-3.5 h-3.5 text-mint" />
              <span>{{ locatingUser ? settings.t('Detecting location...', 'Mendeteksi lokasi...') : settings.t('Locate me to show route & reach', 'Deteksi lokasiku untuk rute') }}</span>
            </button>

            <button
              v-else
              type="button"
              class="w-full h-10 px-3.5 rounded-full font-sans text-[12px] font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              :class="
                routeVisible
                  ? 'bg-white/[0.06] border border-white/20 text-ink-primary'
                  : 'btn-mint'
              "
              @click="emit('toggleRoute')"
            >
              <Loader2 v-if="routeLoading" class="w-3.5 h-3.5 animate-spin" />
              <EyeOff v-else-if="routeVisible" class="w-3.5 h-3.5 text-mint" />
              <Eye v-else class="w-3.5 h-3.5" />
              <span>{{ routeVisible ? settings.t('Hide route & reach', 'Sembunyikan rute') : settings.t('Show route & reach', 'Tampilkan rute & jangkauan') }}</span>
            </button>

            <div v-if="hasUserLocation" class="grid grid-cols-3 gap-1.5">
              <button
                v-for="m in travelModes"
                :key="m.id"
                type="button"
                class="rounded-lg p-2 text-center border transition-all cursor-pointer flex flex-col items-center gap-1"
                :class="
                  currentTravelMode === m.id
                    ? 'bg-mint/15 border-mint/70 text-ink-primary'
                    : 'bg-[#121822] border-white/10 text-ink-secondary'
                "
                @click="emit('selectTravelMode', m.id)"
              >
                <component
                  :is="m.icon"
                  class="w-3.5 h-3.5"
                  :class="currentTravelMode === m.id ? 'text-mint' : 'text-ink-muted'"
                />
                <span class="font-sans text-[11px] font-semibold leading-none">{{ m.label }}</span>
                <span class="font-mono text-[9px] leading-tight text-ink-muted tabular-nums">
                  <template v-if="routesByMode?.[m.id]">
                    {{ formatRouteDistance(routesByMode[m.id]!.distanceKm) }} · {{ formatRouteDuration(routesByMode[m.id]!.durationMin) }}
                  </template>
                  <template v-else-if="routeLoading && currentTravelMode === m.id">
                    {{ settings.t('Routing...', 'Menghitung...') }}
                  </template>
                  <template v-else>
                    {{ settings.t('Tap', 'Ketuk') }}
                  </template>
                </span>
              </button>
            </div>

            <p
              v-if="hasUserLocation && activeRoute"
              class="font-sans text-[11px] leading-snug text-ink-secondary"
            >
              <strong class="font-semibold text-ink-primary">{{ formatRouteDuration(activeRoute.durationMin) }}</strong>
              {{ travelModes.find(m => m.id === currentTravelMode)?.label.toLowerCase() }} {{ settings.t('to', 'ke') }} {{ districtTitle }} ·
              <strong class="font-semibold text-mint">{{ formatRouteDistance(activeRoute.distanceKm) }}</strong>
              {{ settings.t('via streets', 'via jalan') }}.
            </p>
            <p class="font-sans text-[10px] leading-snug text-ink-muted/85">
              {{ settings.t(
                'Optional. Uses device GPS or approximate IP (get.geojs.io, ipapi.co) and public OSRM routing. Ascend does not store your location.',
                'Opsional. Memakai GPS perangkat atau perkiraan IP (get.geojs.io, ipapi.co) dan OSRM publik. Ascend tidak menyimpan lokasimu.',
              ) }}
            </p>
          </div>

          <!-- Ask Ascend Preview Row -->
          <button
            type="button"
            class="w-full px-3 py-2.5 rounded-xl bg-white/[0.025] border border-dashed border-[#334155]/90 hover:border-[#64748B] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
            @click="emit('openAsk')"
          >
            <span class="inline-flex items-center gap-2 min-w-0">
              <Sparkles class="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
              <span class="font-sans text-[12px] font-medium text-[#CBD5E1] truncate">
                {{ settings.t('Ask Ascend about this area', 'Tanya Ascend tentang area ini') }}
              </span>
            </span>
            <span class="px-2 py-0.5 rounded-full bg-signal-amber/10 border border-signal-amber/45 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-signal-amber shrink-0">
              {{ settings.t('COMING SOON', 'SEGERA HADIR') }}
            </span>
          </button>

          <div class="flex justify-end pt-0.5">
            <button
              type="button"
              class="inline-flex items-center gap-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-mint hover:underline cursor-pointer"
              @click="scrollToMobileStep(2)"
            >
              <span>{{ settings.t('NEXT', 'LANJUT') }}</span>
              <ArrowRight class="w-3 h-3" />
            </button>
          </div>
        </section>

        <!-- ==================== STEP 2: COMPARE (SUPPLY VS DEMAND) ==================== -->
        <section ref="step2Ref" class="relative pl-9 pt-1 space-y-3">
          <!-- Hex Stepper Node 2 -->
          <button
            type="button"
            :aria-label="mobileSteps[1].label"
            class="absolute left-0 top-1 w-6 h-6 flex items-center justify-center cursor-pointer"
            @click="scrollToMobileStep(2)"
          >
            <svg viewBox="0 0 24 24" class="w-6 h-6" aria-hidden="true">
              <polygon
                points="12,1 22,6.5 22,17.5 12,23 2,17.5 2,6.5"
                :fill="activeMobileStep >= 2 ? '#10B981' : '#121822'"
                :stroke="activeMobileStep >= 2 ? '#34D399' : '#334155'"
                stroke-width="1.3"
              />
            </svg>
            <Check
              v-if="activeMobileStep > 2"
              class="w-3 h-3 text-[#06241B] absolute"
              :stroke-width="3"
            />
            <span
              v-else
              class="absolute font-mono text-[10px] font-bold leading-none"
              :class="activeMobileStep === 2 ? 'text-[#06241B]' : 'text-ink-muted'"
            >
              2
            </span>
          </button>

          <p class="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-muted">
            <Scale class="w-3.5 h-3.5 text-ink-muted" />
            <span>{{ settings.t('SUPPLY VS DEMAND', 'PASOKAN VS PERMINTAAN') }}</span>
          </p>

          <p class="font-sans text-[14px] leading-[1.55] text-ink-secondary">
            <strong class="font-semibold text-ink-primary">{{ p.actual_k1 }}</strong>
            {{ settings.t('coffee shops within about 500 m; demand typically supports about', 'kedai kopi dalam sekitar 500 m; permintaan biasanya menopang sekitar') }}
            <strong class="font-semibold text-ink-primary">{{ expectedFormatted }}</strong>.
          </p>

          <!-- 2-Column KPI Cards + Anchored Interactive "What Supports Means" Popover -->
          <div ref="supportsInfoWrapRef" class="relative space-y-2.5">
            <div class="grid grid-cols-2 gap-2.5">
              <!-- Actual Shops Card (Dashed Warning Outline When Low Confidence) -->
              <div
                class="rounded-xl bg-[#0B0F16]/90 p-3.5 border transition-colors"
                :class="
                  p.confidence === 'low'
                    ? 'border-dashed border-signal-coral/70'
                    : 'border-white/[0.09]'
                "
              >
                <p
                  class="font-display font-bold text-[30px] leading-none tabular-nums"
                  :style="{ color: labelInfo.color }"
                >
                  {{ p.actual_k1 }}
                </p>
                <p class="mt-2 font-mono text-[8.5px] uppercase tracking-[0.08em] text-ink-muted leading-snug">
                  {{ settings.t('COFFEE SHOPS WITHIN ABOUT 500 M', 'KEDAI KOPI DALAM SEKITAR 500 M') }}
                </p>
                <p class="mt-1 font-mono text-[8.5px] text-ink-muted/75">
                  {{ p.actual }} {{ settings.t('right in this spot', 'tepat di titik ini') }}
                </p>
              </div>

              <!-- Demand Supports Card with Interactive (i) Button -->
              <div class="rounded-xl bg-[#0B0F16]/90 border border-white/[0.09] p-3.5 flex flex-col justify-between">
                <p class="font-display font-bold text-[30px] text-ink-primary leading-none tabular-nums">
                  ~{{ expectedFormatted }}
                </p>
                <div class="mt-2 flex items-end justify-between gap-1.5">
                  <div class="min-w-0">
                    <p class="font-mono text-[8.5px] uppercase tracking-[0.08em] text-ink-muted leading-snug">
                      {{ settings.t('DEMAND TYPICALLY SUPPORTS', 'DAYA DUKUNG PERMINTAAN') }}
                    </p>
                    <p class="mt-1 font-mono text-[8.5px] text-ink-muted/75">
                      ~{{ formatExpectedCount(p.expected) }} {{ settings.t('in this spot', 'di titik ini') }}
                    </p>
                  </div>
                  <button
                    type="button"
                    :aria-expanded="supportsInfoOpen"
                    :aria-label="settings.t('What supports means', 'Arti daya dukung')"
                    class="w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    :class="
                      supportsInfoOpen
                        ? 'bg-[#3B82F6] border-[#60A5FA] text-white'
                        : 'bg-[#3B82F6]/15 border-[#60A5FA]/55 text-[#60A5FA] hover:bg-[#3B82F6]/25'
                    "
                    @click.stop="supportsInfoOpen = !supportsInfoOpen"
                  >
                    <Info class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <!-- Interactive Popover: WHAT "SUPPORTS" MEANS -->
            <Transition
              enter-active-class="transition duration-150 ease-out"
              enter-from-class="opacity-0 -translate-y-1 scale-[0.98]"
              enter-to-class="opacity-100 translate-y-0 scale-100"
              leave-active-class="transition duration-120 ease-in"
              leave-from-class="opacity-100 translate-y-0 scale-100"
              leave-to-class="opacity-0 -translate-y-1 scale-[0.98]"
            >
              <div
                v-if="supportsInfoOpen"
                role="dialog"
                :aria-label="settings.t('What supports means', 'Arti daya dukung')"
                class="rounded-2xl bg-[#141C28] border border-white/20 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.8)] space-y-2.5"
                @click.stop
              >
                <div class="flex items-center justify-between gap-2">
                  <p class="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-primary">
                    {{ settings.t('WHAT "SUPPORTS" MEANS', 'ARTI "DAYA DUKUNG"') }}
                  </p>
                  <button
                    type="button"
                    :aria-label="settings.t('Close explanation', 'Tutup penjelasan')"
                    class="w-7 h-7 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center text-ink-primary cursor-pointer"
                    @click="supportsInfoOpen = false"
                  >
                    <X class="w-3.5 h-3.5" />
                  </button>
                </div>
                <p class="font-sans text-[12.5px] leading-[1.58] text-ink-secondary">
                  {{ settings.t(
                    '“Supports” is a model’s estimate of how many coffee shops an area would usually have, judging only by who is around (residents, campuses, schools, offices, and transit). It never uses shop counts as input.',
                    '“Daya dukung” adalah perkiraan model tentang berapa banyak kedai kopi yang biasanya ada di area ini, hanya berdasarkan aktivitas sekitar (penduduk, kampus, sekolah, kantor, dan transit). Hitungan kedai tidak pernah dijadikan input model.',
                  ) }}
                </p>
                <p class="font-mono text-[8.5px] uppercase tracking-[0.11em] text-ink-muted">
                  {{ settings.t('TAP OUTSIDE OR PRESS ESC TO CLOSE', 'KETUK DI LUAR ATAU TEKAN ESC UNTUK MENUTUP') }}
                </p>
              </div>
            </Transition>
          </div>

          <!-- Patterned NOW vs SUPPORTS Bars + Visual GAP Cue -->
          <div class="space-y-2 pt-0.5">
            <div class="flex items-center gap-2.5">
              <span class="w-16 text-left font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-secondary shrink-0">
                {{ settings.t('NOW', 'SAAT INI') }}
              </span>
              <div class="flex-1 h-3.5 rounded-[5px] bg-white/[0.04] overflow-hidden">
                <div
                  v-if="actualBarPct > 0"
                  class="h-full rounded-[5px] border border-white/20 transition-all duration-500 ease-signal"
                  :style="{ width: `${actualBarPct.toFixed(1)}%`, ...nowBarPatternStyle }"
                />
              </div>
            </div>

            <div class="flex items-center gap-2.5">
              <span class="w-16 text-left font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-muted shrink-0">
                {{ settings.t('SUPPORTS', 'KAPASITAS') }}
              </span>
              <div class="flex-1 h-3.5 rounded-[5px] bg-white/[0.03] relative overflow-hidden">
                <div
                  v-if="expectedBarPct > 0"
                  class="h-full rounded-[5px] border border-dashed border-[#CBD5E1]/75 bg-white/[0.06] transition-all duration-500 ease-signal"
                  :style="{ width: `${expectedBarPct.toFixed(1)}%` }"
                />
              </div>
            </div>

            <!-- Subtle Visual GAP Span Indicator When Actual vs Supports Diverge -->
            <div v-if="barGapCue" class="flex items-center gap-2.5">
              <span class="w-16 shrink-0" aria-hidden="true" />
              <div class="flex-1 relative h-4">
                <div
                  class="absolute top-0 flex flex-col items-center"
                  :style="{ left: `${barGapCue.leftPct.toFixed(1)}%`, width: `${barGapCue.widthPct.toFixed(1)}%` }"
                >
                  <div class="w-full flex items-center">
                    <span class="w-px h-2 bg-ink-muted/65" />
                    <span class="flex-1 border-t border-dashed border-ink-muted/65" />
                    <span class="w-px h-2 bg-ink-muted/65" />
                  </div>
                  <span class="font-mono text-[8px] uppercase tracking-[0.12em] text-ink-muted leading-none mt-0.5">
                    {{ settings.t('GAP', 'SELISIH') }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Quiet-Area Helpful Hint Card for Not Enough Demand -->
          <div
            v-if="p.label === 'not_enough_demand'"
            class="rounded-xl bg-white/[0.03] border border-dashed border-[#475569]/80 px-3 py-2.5 font-sans text-[11.5px] leading-snug text-ink-secondary"
          >
            {{ settings.t(
              'A quiet area is not a bad area. It may suit a different business type.',
              'Area yang sepi bukan berarti buruk. Area ini mungkin lebih cocok untuk jenis usaha lain.',
            ) }}
          </div>

          <p class="font-sans text-[11.5px] leading-[1.52] text-ink-muted">
            {{ settings.t('Measured over about 500 m (this area + 6 neighbors). A label is given only when the gap is bigger than chance.', 'Diukur dalam sekitar 500 m (area ini + 6 tetangga). Label hanya diberikan jika selisihnya melampaui variasi acak.') }}
          </p>

          <div class="flex justify-end pt-0.5">
            <button
              type="button"
              class="inline-flex items-center gap-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-mint hover:underline cursor-pointer"
              @click="scrollToMobileStep(3)"
            >
              <span>{{ settings.t('NEXT', 'LANJUT') }}</span>
              <ArrowRight class="w-3 h-3" />
            </button>
          </div>
        </section>

        <!-- ==================== STEP 3: WHY THIS LABEL ==================== -->
        <section ref="step3Ref" class="relative pl-9 pt-1 space-y-3">
          <!-- Hex Stepper Node 3 -->
          <button
            type="button"
            :aria-label="mobileSteps[2].label"
            class="absolute left-0 top-1 w-6 h-6 flex items-center justify-center cursor-pointer"
            @click="scrollToMobileStep(3)"
          >
            <svg viewBox="0 0 24 24" class="w-6 h-6" aria-hidden="true">
              <polygon
                points="12,1 22,6.5 22,17.5 12,23 2,17.5 2,6.5"
                :fill="activeMobileStep >= 3 ? '#10B981' : '#121822'"
                :stroke="activeMobileStep >= 3 ? '#34D399' : '#334155'"
                stroke-width="1.3"
              />
            </svg>
            <Check
              v-if="activeMobileStep > 3"
              class="w-3 h-3 text-[#06241B] absolute"
              :stroke-width="3"
            />
            <span
              v-else
              class="absolute font-mono text-[10px] font-bold leading-none"
              :class="activeMobileStep === 3 ? 'text-[#06241B]' : 'text-ink-muted'"
            >
              3
            </span>
          </button>

          <div class="flex items-center justify-between gap-2">
            <p class="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-muted">
              <BarChart3 class="w-3.5 h-3.5 text-ink-muted" />
              <span>{{ settings.homeCopy.value.mapPage.drivesTitle }}</span>
            </p>
            <span class="font-mono text-[8.5px] uppercase tracking-[0.08em] text-ink-muted/80">
              {{ settings.t('TOP 3 FACTORS', '3 FAKTOR UTAMA') }}
            </span>
          </div>

          <p class="font-sans text-[14px] leading-[1.5] text-ink-secondary">
            {{ settings.t('Biggest push:', 'Pendorong utama:') }}
            <strong class="font-semibold text-ink-primary">{{ biggestPushText }}.</strong>
          </p>

          <!-- Diverging Center-Axis Directional Bars -->
          <div class="relative pt-3 pb-1">
            <span
              class="pointer-events-none absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-[1.5px] bg-gradient-to-b from-white/55 via-[#E2E8F0]/80 to-white/55 shadow-[0_0_8px_rgba(248,250,252,0.45)] z-10"
              aria-hidden="true"
            />
            <span
              class="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-1.5 px-1.5 py-0.2 rounded bg-[#141C28] border border-white/25 font-mono text-[7.5px] uppercase tracking-[0.1em] text-[#E2E8F0] z-20"
              aria-hidden="true"
            >
              BASE
            </span>

            <ul class="space-y-3 relative">
              <li
                v-for="(factor, fi) in p.factors"
                :key="fi"
                class="space-y-1.5"
              >
                <div class="area-factor-pill relative z-20 inline-flex items-center gap-1.5 pr-2 bg-[#10151E]/90 rounded font-sans text-[12.5px] text-ink-primary">
                  <ArrowUpRight
                    v-if="factorDirection(factor) === 'up'"
                    class="w-3.5 h-3.5 text-mint shrink-0"
                    :stroke-width="2.4"
                  />
                  <ArrowDownRight
                    v-else
                    class="w-3.5 h-3.5 shrink-0"
                    :class="p.label === 'not_enough_demand' ? 'text-[#94A3B8]' : 'text-signal-amber'"
                    :stroke-width="2.4"
                  />
                  <span>{{ settings.translateFactor(factor.text) }}</span>
                </div>

                <div class="grid grid-cols-2 items-center h-2.5 rounded-full bg-white/[0.06] border border-white/[0.08] overflow-visible relative">
                  <span
                    class="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-1 -bottom-1 w-[2.5px] rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)] z-20"
                    aria-hidden="true"
                  />
                  <div class="h-full flex justify-end overflow-hidden rounded-l-full">
                    <div
                      v-if="factorDirection(factor) === 'down'"
                      class="h-full rounded-l-full transition-all duration-500"
                      :class="p.label === 'not_enough_demand' ? 'bg-[#94A3B8]' : 'bg-signal-amber'"
                      :style="{ width: `${FACTOR_BAR_WIDTH_PCT}%` }"
                    />
                  </div>
                  <div class="h-full flex justify-start overflow-hidden rounded-r-full">
                    <div
                      v-if="factorDirection(factor) === 'up'"
                      class="h-full rounded-r-full bg-mint transition-all duration-500"
                      :style="{ width: `${FACTOR_BAR_WIDTH_PCT}%` }"
                    />
                  </div>
                </div>
              </li>
            </ul>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div class="flex items-center gap-3 font-mono text-[8.5px] uppercase tracking-[0.08em] text-ink-muted">
              <span class="inline-flex items-center gap-1">
                <span class="w-2 h-2 rounded-[2px] bg-mint" />
                {{ settings.t('RAISES DEMAND', 'NAIKKAN PERMINTAAN') }}
              </span>
              <span class="inline-flex items-center gap-1">
                <span
                  class="w-2 h-2 rounded-[2px]"
                  :class="p.label === 'not_enough_demand' ? 'bg-[#94A3B8]' : 'bg-signal-amber'"
                />
                {{ settings.t('LOWERS DEMAND', 'TURUNKAN PERMINTAAN') }}
              </span>
            </div>
            <span class="font-mono text-[8.5px] uppercase tracking-[0.06em] text-ink-muted/80">
              {{ settings.t('DIRECTION ONLY', 'HANYA ARAH') }}
            </span>
          </div>

          <p class="font-sans text-[11.5px] leading-[1.52] text-ink-muted">
            {{ settings.t('These factors explain the estimated demand at this spot, not the label itself. Arrows show direction only, not amounts. Factors come from open data on residents, shops, hotels, campuses, offices, schools, health facilities and transit.', 'Faktor ini menjelaskan perkiraan permintaan di titik ini, bukan labelnya. Panah hanya menunjukkan arah, bukan besaran. Faktor berasal dari data terbuka penduduk, toko, hotel, kampus, kantor, sekolah, fasilitas kesehatan, dan transit.') }}
          </p>

          <div class="flex justify-end pt-0.5">
            <button
              type="button"
              class="inline-flex items-center gap-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-mint hover:underline cursor-pointer"
              @click="scrollToMobileStep(4)"
            >
              <span>{{ settings.t('NEXT', 'LANJUT') }}</span>
              <ArrowRight class="w-3 h-3" />
            </button>
          </div>
        </section>

        <!-- ==================== STEP 4: LIMITS & GOOD TO KNOW ==================== -->
        <section ref="step4Ref" class="relative pl-9 pt-1 pb-2 space-y-3.5">
          <!-- Hex Stepper Node 4 -->
          <button
            type="button"
            :aria-label="mobileSteps[3].label"
            class="absolute left-0 top-1 w-6 h-6 flex items-center justify-center cursor-pointer"
            @click="scrollToMobileStep(4)"
          >
            <svg viewBox="0 0 24 24" class="w-6 h-6" aria-hidden="true">
              <polygon
                points="12,1 22,6.5 22,17.5 12,23 2,17.5 2,6.5"
                :fill="activeMobileStep >= 4 ? '#10B981' : '#121822'"
                :stroke="activeMobileStep >= 4 ? '#34D399' : '#334155'"
                stroke-width="1.3"
              />
            </svg>
            <span
              class="absolute font-mono text-[10px] font-bold leading-none"
              :class="activeMobileStep >= 4 ? 'text-[#06241B]' : 'text-ink-muted'"
            >
              4
            </span>
          </button>

          <p class="font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-muted">
            {{ settings.t('GOOD TO KNOW', 'PERLU DIKETAHUI') }}
          </p>

          <!-- Honest Boundaries Card ("What Ascend does not do") -->
          <div class="rounded-xl bg-[#0B0F16]/90 border border-white/10 p-4 space-y-3">
            <h3 class="font-display font-bold text-[15px] text-ink-primary">
              {{ settings.t('What Ascend does not do', 'Yang tidak dilakukan Ascend') }}
            </h3>
            <ul class="space-y-2">
              <li
                v-for="lim in whatAscendDoesNotDo"
                :key="lim.id"
                class="flex items-center justify-between gap-2 text-[12.5px] font-sans text-ink-secondary"
              >
                <span class="inline-flex items-center gap-2">
                  <span class="w-1.5 h-1.5 rounded-full bg-[#64748B] shrink-0" aria-hidden="true" />
                  <span>{{ lim.label }}</span>
                </span>
                <X v-if="lim.kind === 'x'" class="w-3.5 h-3.5 text-ink-muted shrink-0" />
                <Ban v-else class="w-3.5 h-3.5 text-ink-muted shrink-0" />
              </li>
            </ul>
          </div>

          <div class="space-y-1.5">
            <p class="font-sans text-[11.5px] leading-[1.52] text-ink-muted">
              {{ settings.t(
                'Estimate based on open data. Not financial advice. Check zoning and permits with official sources before signing a lease.',
                'Perkiraan berbasis data terbuka. Bukan nasihat keuangan. Periksa zonasi dan perizinan dari sumber resmi sebelum menandatangani sewa.',
              ) }}
            </p>
            <button
              type="button"
              class="font-sans text-[12px] font-semibold text-mint underline underline-offset-4 hover:text-ink-primary transition-colors cursor-pointer"
              @click="emit('openAbout')"
            >
              {{ settings.t('About', 'Tentang Ascend') }}
            </button>
          </div>

          <!-- Upcoming Phase 2 & 3 Preview Cards (Full Feature Parity) -->
          <div class="space-y-2.5 pt-1">
            <!-- Best Fit by Business Type -->
            <div class="rounded-xl bg-white/[0.02] border border-dashed border-[#334155]/90 p-3.5 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 font-sans text-[12.5px] font-semibold text-[#CBD5E1]">
                  <Store class="w-3.5 h-3.5 text-[#64748B]" />
                  <span>{{ settings.t('Best fit by business type', 'Kecocokan jenis usaha') }}</span>
                </span>
                <span class="px-2 py-0.5 rounded-full bg-signal-amber/10 border border-signal-amber/45 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-signal-amber shrink-0">
                  {{ settings.t('COMING SOON', 'SEGERA HADIR') }}
                </span>
              </div>
              <p class="font-sans text-[11.5px] text-[#94A3B8] leading-snug">
                {{ settings.t('Coffee shop:', 'Kedai kopi:') }} <strong class="font-semibold text-ink-primary">{{ localizedLabelInfo.title.toLowerCase() }}</strong>
                · {{ settings.t('Eatery:', 'Warung makan:') }} {{ settings.t('coming soon.', 'segera hadir.') }}
              </p>
              <div class="flex flex-wrap items-center gap-1.5">
                <UiLabelBadge :label="p.label" size="sm" uppercase />
                <span class="px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/10 font-mono text-[8.5px] uppercase text-[#94A3B8]">
                  {{ settings.t('EATERY · PENDING', 'WARUNG · MENUNGGU') }}
                </span>
              </div>
            </div>

            <!-- Walking Reach -->
            <div class="rounded-xl bg-white/[0.02] border border-dashed border-[#334155]/90 p-3.5 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 font-sans text-[12.5px] font-semibold text-[#CBD5E1]">
                  <Footprints class="w-3.5 h-3.5 text-[#64748B]" />
                  <span>{{ settings.t('Walking reach', 'Jangkauan jalan kaki') }}</span>
                </span>
                <span class="px-2 py-0.5 rounded-full bg-signal-amber/10 border border-signal-amber/45 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-signal-amber shrink-0">
                  {{ settings.t('COMING SOON', 'SEGERA HADIR') }}
                </span>
              </div>
              <p class="font-sans text-[11.5px] text-[#94A3B8] leading-snug">
                {{ settings.t('Coffee shops reachable within a 5-minute walk along walkable streets.', 'Kedai kopi dalam jangkauan 5 menit berjalan kaki menyusuri jalan.') }}
              </p>
            </div>

            <!-- Break-even -->
            <div class="rounded-xl bg-white/[0.02] border border-dashed border-[#334155]/90 p-3.5 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 font-sans text-[12.5px] font-semibold text-[#CBD5E1]">
                  <Calculator class="w-3.5 h-3.5 text-[#64748B]" />
                  <span>{{ settings.t('Break-even', 'Balik modal') }}</span>
                </span>
                <span class="px-2 py-0.5 rounded-full bg-signal-amber/10 border border-signal-amber/45 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-signal-amber shrink-0">
                  {{ settings.t('COMING SOON', 'SEGERA HADIR') }}
                </span>
              </div>
              <p class="font-sans text-[11.5px] text-[#94A3B8] leading-snug">
                {{ settings.t('How many cups a day would cover your own prices and costs here?', 'Berapa cangkir per hari untuk menutup harga dan biaya usahamu di sini?') }}
              </p>
            </div>

            <!-- Rent -->
            <div class="rounded-xl bg-white/[0.02] border border-dashed border-[#334155]/90 p-3.5 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 font-sans text-[12.5px] font-semibold text-[#CBD5E1]">
                  <Tag class="w-3.5 h-3.5 text-[#64748B]" />
                  <span>{{ settings.t('Rent', 'Sewa') }}</span>
                </span>
                <span class="px-2 py-0.5 rounded-full bg-signal-amber/10 border border-signal-amber/45 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-signal-amber shrink-0">
                  {{ settings.t('PHASE 3', 'FASE 3') }}
                </span>
              </div>
              <p class="font-sans text-[11.5px] text-[#94A3B8] leading-snug">
                {{ settings.t('Add your own rent quote to weigh it against this area (saved only in this browser).', 'Tambahkan penawaran sewamu untuk ditimbang terhadap kondisi area ini.') }}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>

    <!-- Sticky Bottom Action Bar: Primary Full-Width Save CTA + Circular Spark/Ask Button -->
    <div
      class="shrink-0 px-4 pt-3 border-t border-white/10 bg-[#0D121A]/95 backdrop-blur-md space-y-1.5"
      style="padding-bottom: max(12px, env(safe-area-inset-bottom));"
    >
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="flex-1 h-11 rounded-full font-sans text-[13.5px] font-bold inline-flex items-center justify-center gap-2 transition-all duration-fast ease-signal cursor-pointer"
          :class="
            saved
              ? 'bg-mint/15 border border-mint text-mint hover:bg-mint/20'
              : 'btn-mint shadow-[0_0_24px_rgba(16,185,129,0.28)]'
          "
          @click="emit('toggleShortlist')"
        >
          <BookmarkCheck v-if="saved" class="w-4 h-4" />
          <Bookmark v-else class="w-4 h-4" />
          <span>{{ saved ? settings.t('Saved to shortlist', 'Tersimpan di daftar') : settings.t('Save to shortlist', 'Simpan ke daftar') }}</span>
        </button>

        <button
          type="button"
          :aria-label="settings.t('Ask Ascend (Coming soon)', 'Tanya Ascend (Segera hadir)')"
          :title="settings.t('Ask Ascend · Coming soon', 'Tanya Ascend · Segera hadir')"
          class="relative w-11 h-11 rounded-full bg-white/[0.04] border border-dashed border-[#475569] hover:border-mint/60 text-[#CBD5E1] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          @click="emit('openAsk')"
        >
          <Sparkles class="w-4 h-4" />
          <span
            class="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-signal-amber"
            aria-hidden="true"
          />
        </button>
      </div>

      <p v-if="limitReached" class="text-center font-sans text-[11px] text-signal-amber">
        {{ settings.t('Shortlist is full (max 10 areas). Remove one saved spot first.', 'Daftar pendek penuh (maks 10 area). Hapus satu area terlebih dahulu.') }}
      </p>
      <p v-else-if="!storageAvailable" class="text-center font-sans text-[11px] text-ink-muted">
        {{ settings.t('Browser storage is unavailable; saved picks stay active for this session only.', 'Penyimpanan browser tidak tersedia; pilihan tersimpan hanya aktif selama sesi ini.') }}
      </p>
    </div>
  </div>

  <!-- =========================================================================
       DESKTOP AREA INSPECTOR PANEL (100% UNCHANGED)
       ========================================================================= -->
  <div v-else class="flex-1 flex flex-col min-h-0">
    <!-- Scrollable Body (Consistent Desktop Proportions) -->
    <div class="flex-1 overflow-y-auto px-5 py-4 space-y-5">
      <!-- Top Back Row + Download Area Field Brief + ESC Keycap -->
      <div class="flex items-center justify-between gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 min-h-[34px] text-[12px] font-sans text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer"
          @click="emit('back')"
        >
          <ArrowLeft class="w-3.5 h-3.5" />
          <span>{{ settings.t('Back to map', 'Kembali ke peta') }}</span>
        </button>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-full border text-[11px] font-mono uppercase tracking-[0.06em] transition-colors cursor-pointer"
            :class="
              briefDownloaded
                ? 'bg-mint/15 border-mint/60 text-mint font-bold'
                : 'bg-white/[0.04] border-white/15 text-ink-secondary hover:border-mint/60 hover:text-mint'
            "
            :title="settings.t('Download area field-check brief (.txt)', 'Unduh ringkasan survei lapangan area (.txt)')"
            @click="handleDownloadBrief"
          >
            <Check v-if="briefDownloaded" class="w-3 h-3" />
            <Download v-else class="w-3 h-3" />
            <span>{{ briefDownloaded ? settings.t('Saved', 'Terunduh') : settings.t('Download', 'Unduh') }}</span>
          </button>

          <span class="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/10 font-mono text-[9.5px] tracking-[0.1em] text-ink-muted uppercase">
            ESC
          </span>
        </div>
      </div>

      <!-- Area Identity Header -->
      <div class="flex items-start gap-3.5">
        <div class="shrink-0">
          <MapHexBadge :label="p.label" size="lg" />
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h2 class="font-editorial font-semibold text-[22px] text-ink-primary leading-tight break-words">
              {{ districtTitle }}
            </h2>
            <span class="font-sans text-[12px] text-ink-muted">
              {{ areaSubtitle }}
            </span>
          </div>

          <div class="mt-2 flex flex-wrap items-center gap-1.5">
            <UiLabelBadge :label="p.label" size="sm" uppercase />
            <span
              v-if="p.confidence === 'low'"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-dashed border-[#94A3B8]/65 bg-white/[0.04] font-mono text-[9.5px] font-bold uppercase tracking-[0.06em] text-[#CBD5E1]"
            >
              {{ settings.confidenceText.value.low.title }}
            </span>
            <span
              v-if="distanceKm !== null && distanceKm !== undefined"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-mint/15 border border-mint/40 font-mono text-[9.5px] font-semibold tracking-[0.04em] text-mint"
            >
              <Navigation class="w-2.5 h-2.5" />
              <span>{{ formatDistanceKm(distanceKm) }}</span>
            </span>
          </div>
        </div>
      </div>

      <!-- Label Meaning Summary (4 state-matched copies with bold emphasis & color-matched icon) -->
      <div class="space-y-2">
        <p class="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-muted">
          <Coffee class="w-3.5 h-3.5 shrink-0" :style="{ color: labelInfo.color }" />
          <span>{{ settings.t('COFFEE SHOP · LABEL FOR THIS AREA', 'KEDAI KOPI · LABEL AREA INI') }}</span>
        </p>

        <p class="font-sans text-[13.5px] leading-[1.58] text-ink-secondary">
          <template v-if="settings.isId.value">
            {{ localizedLabelInfo.headlineDescription }}
          </template>
          <template v-else-if="p.label === 'opportunity'">
            <strong class="font-semibold text-ink-primary">Fewer</strong>
            coffee shops than demand here typically supports.
          </template>
          <template v-else-if="p.label === 'fair'">
            Coffee shops here are
            <strong class="font-semibold text-ink-primary">about what</strong>
            demand typically supports.
          </template>
          <template v-else-if="p.label === 'crowded'">
            <strong class="font-semibold text-ink-primary">More</strong>
            coffee shops than demand here typically supports.
          </template>
          <template v-else>
            <strong class="font-semibold text-ink-primary">Too few</strong>
            people nearby for a coffee shop to be sure of steady custom.
          </template>
        </p>

        <p
          v-if="localizedLabelInfo.extraHint"
          class="font-sans text-[12px] leading-[1.55] text-ink-muted"
        >
          {{ localizedLabelInfo.extraHint }}
        </p>

        <!-- Low Confidence Honest Warning -->
        <div
          v-if="p.confidence === 'low'"
          class="mt-2.5 rounded-xl bg-signal-amber/10 border border-signal-amber/45 p-3 flex items-start gap-2.5"
        >
          <AlertTriangle class="w-4 h-4 text-signal-amber shrink-0 mt-0.5" :stroke-width="2" />
          <p class="font-sans text-[12px] leading-[1.55] text-[#FDE68A]">
            {{ settings.confidenceText.value.low.note }}
          </p>
        </div>
      </div>

      <!-- REAL-TIME ROUTE & REACH FROM USER PIN (HOW TO GET HERE) -->
      <div class="pt-4 border-t border-white/10 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <p class="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-mint">
            <Navigation class="w-3.5 h-3.5 text-mint" />
            <span>{{ settings.t('HOW TO GET HERE', 'RUTE & JANGKAUAN') }}</span>
          </p>
          <span
            v-if="hasUserLocation && activeRoute"
            class="font-mono text-[9px] uppercase tracking-[0.1em] text-ink-muted"
          >
            {{ activeRoute.source === 'osrm' ? settings.t('LIVE STREETS', 'JALAN LANGSUNG') : settings.t('ESTIMATED', 'PERKIRAAN') }}
          </span>
        </div>

        <!-- Primary Toggle or Locate Trigger -->
        <button
          v-if="!hasUserLocation"
          type="button"
          class="w-full h-11 px-4 rounded-full bg-[#152028] hover:bg-[#192A2D] border border-mint/45 hover:border-mint text-ink-primary font-sans text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.14)]"
          @click="emit('requestLocation')"
        >
          <Loader2 v-if="locatingUser" class="w-4 h-4 text-mint animate-spin" />
          <LocateFixed v-else class="w-4 h-4 text-mint" />
          <span>{{ locatingUser ? settings.t('Detecting your device location...', 'Mendeteksi lokasi perangkatmu...') : settings.t('Locate me to show route & reach', 'Deteksi lokasiku untuk rute & jangkauan') }}</span>
        </button>

        <button
          v-else
          type="button"
          class="w-full h-11 px-4 rounded-full font-sans text-[12.5px] font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
          :class="
            routeVisible
              ? 'bg-white/[0.06] border border-white/20 hover:border-mint/60 text-ink-primary'
              : 'btn-mint shadow-[0_0_20px_rgba(16,185,129,0.3)]'
          "
          @click="emit('toggleRoute')"
        >
          <Loader2 v-if="routeLoading" class="w-4 h-4 animate-spin" />
          <EyeOff v-else-if="routeVisible" class="w-4 h-4 text-mint" />
          <Eye v-else class="w-4 h-4" />
          <span>{{ routeVisible ? settings.t('Hide route & reach', 'Sembunyikan rute & jangkauan') : settings.t('Show route & reach', 'Tampilkan rute & jangkauan') }}</span>
        </button>

        <!-- 3 Real-Time Travel Mode Cards (Walking | Driving | Cycling) -->
        <div
          v-if="hasUserLocation"
          class="grid grid-cols-3 gap-2"
        >
          <button
            v-for="m in travelModes"
            :key="m.id"
            type="button"
            class="rounded-xl p-2.5 text-center border transition-all cursor-pointer flex flex-col items-center gap-1"
            :class="
              currentTravelMode === m.id
                ? 'bg-mint/15 border-mint/70 text-ink-primary shadow-[0_0_16px_rgba(16,185,129,0.18)]'
                : 'bg-[#0B0F16]/90 border-white/10 hover:border-white/25 text-ink-secondary'
            "
            @click="emit('selectTravelMode', m.id)"
          >
            <component
              :is="m.icon"
              class="w-4 h-4"
              :class="currentTravelMode === m.id ? 'text-mint' : 'text-ink-muted'"
            />
            <span class="font-sans text-[11.5px] font-semibold leading-none">
              {{ m.label }}
            </span>
            <span class="font-mono text-[9.5px] leading-tight text-ink-muted tabular-nums">
              <template v-if="routesByMode?.[m.id]">
                {{ formatRouteDistance(routesByMode[m.id]!.distanceKm) }} · {{ formatRouteDuration(routesByMode[m.id]!.durationMin) }}
              </template>
              <template v-else-if="routeLoading && currentTravelMode === m.id">
                {{ settings.t('Routing...', 'Menghitung...') }}
              </template>
              <template v-else>
                {{ settings.t('Tap to load', 'Ketuk untuk muat') }}
              </template>
            </span>
          </button>
        </div>

        <!-- Live Street Distance Explanation Summary -->
        <p
          v-if="hasUserLocation && activeRoute"
          class="rounded-xl bg-[#0B0F16]/85 border border-white/[0.08] px-3 py-2 font-sans text-[11.5px] leading-snug text-ink-secondary"
        >
          <strong class="font-semibold text-ink-primary">
            {{ formatRouteDuration(activeRoute.durationMin) }}
          </strong>
          {{ travelModes.find(m => m.id === currentTravelMode)?.label.toLowerCase() }} {{ settings.t('to', 'ke') }} {{ districtTitle }} ·
          <strong class="font-semibold text-mint">
            {{ formatRouteDistance(activeRoute.distanceKm) }}
          </strong>
          {{ settings.t('via streets', 'via jalan') }} ({{ activeRoute.ratio }}x {{ settings.t('straight-line distance', 'jarak lurus') }}).
        </p>

        <p
          v-else-if="!hasUserLocation"
          class="font-sans text-[11.5px] leading-snug text-ink-muted"
        >
          {{ settings.t('Calculates real street distance and travel time from your current pin to this area.', 'Menghitung jarak jalan nyata dan waktu tempuh dari pin lokasimu ke area ini.') }}
        </p>

        <p class="font-sans text-[10.5px] leading-snug text-ink-muted/90">
          {{ settings.t(
            'Optional. Uses your device location; if that fails, an approximate location is looked up from your IP address (get.geojs.io, ipapi.co). Routes are calculated by public OSRM routing servers, which receive your location and this area. Ascend does not store it.',
            'Opsional. Memakai lokasi perangkatmu; jika gagal, lokasi perkiraan dicari dari alamat IP-mu (get.geojs.io, ipapi.co). Rute dihitung oleh server routing publik OSRM, yang menerima lokasimu dan area ini. Ascend tidak menyimpannya.',
          ) }}
        </p>
      </div>

      <!-- Ask Ascend About This Area Preview Row (Neutral Grey + Warm Amber COMING SOON) -->
      <button
        type="button"
        class="w-full p-3.5 rounded-xl bg-white/[0.025] border border-dashed border-[#334155]/90 hover:border-[#64748B] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        @click="emit('openAsk')"
      >
        <div class="flex items-start gap-2.5 min-w-0">
          <Sparkles class="w-4 h-4 text-[#94A3B8] shrink-0 mt-0.5" />
          <div class="min-w-0">
            <p class="font-sans text-[12.5px] font-medium text-[#CBD5E1] leading-snug">
              {{ settings.t('Ask Ascend about this area', 'Tanya Ascend tentang area ini') }}
            </p>
            <p class="mt-0.5 font-sans text-[11px] text-[#64748B] leading-snug">
              {{ settings.t('Get an explanation or compare with other areas', 'Dapatkan penjelasan atau bandingkan dengan area lain') }}
            </p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <span class="px-2 py-0.5 rounded-full bg-signal-amber/10 border border-signal-amber/45 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-signal-amber">
            {{ settings.t('COMING SOON', 'SEGERA HADIR') }}
          </span>
          <ChevronRight class="w-3.5 h-3.5 text-[#64748B]" />
        </div>
      </button>

      <!-- SUPPLY VS DEMAND (Real 500 m neighborhood counts from coffee_shop.geojson) -->
      <div class="pt-4 border-t border-white/10 space-y-3.5">
        <p class="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
          <Scale class="w-3.5 h-3.5 text-ink-muted" />
          <span>{{ settings.t('SUPPLY VS DEMAND', 'PASOKAN VS PERMINTAAN') }}</span>
        </p>

        <p class="font-sans text-[13.5px] leading-[1.58] text-ink-secondary">
          <strong class="font-semibold text-ink-primary">{{ p.actual_k1 }}</strong>
          {{ settings.t('coffee shops within about 500 m; demand typically supports about', 'kedai kopi dalam sekitar 500 m; permintaan biasanya menopang sekitar') }}
          <strong class="font-semibold text-ink-primary">{{ expectedFormatted }}</strong>.
        </p>

        <!-- Dual KPI Cards -->
        <div class="grid grid-cols-2 gap-2.5">
          <div class="rounded-xl bg-[#0B0F16]/90 border border-white/[0.08] p-3.5">
            <p class="font-display font-bold text-[28px] text-ink-primary leading-none tabular-nums">
              {{ p.actual_k1 }}
            </p>
            <p class="mt-2 font-mono text-[9px] uppercase tracking-[0.08em] text-ink-muted leading-snug">
              {{ settings.t('Coffee shops within about 500 m', 'Kedai kopi dalam sekitar 500 m') }}
            </p>
            <p class="mt-1 font-mono text-[9px] text-ink-muted/80">
              {{ p.actual }} {{ settings.t('right in this spot', 'tepat di titik ini') }}
            </p>
          </div>

          <div class="rounded-xl bg-[#0B0F16]/90 border border-white/[0.08] p-3.5">
            <p
              class="font-display font-bold text-[28px] leading-none tabular-nums"
              :style="{ color: p.label === 'not_enough_demand' ? '#CBD5E1' : '#34D399' }"
            >
              ~{{ expectedFormatted }}
            </p>
            <p class="mt-2 font-mono text-[9px] uppercase tracking-[0.08em] text-ink-muted leading-snug">
              {{ settings.t('Demand typically supports', 'Daya dukung permintaan') }}
            </p>
            <p class="mt-1 font-mono text-[9px] text-ink-muted/80">
              ~{{ formatExpectedCount(p.expected) }} {{ settings.t('in this spot', 'di titik ini') }}
            </p>
          </div>
        </div>

        <!-- Visual Dual Comparison Bar -->
        <div class="space-y-2 pt-0.5">
          <div class="flex items-center gap-2.5">
            <span class="w-16 text-left font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-secondary shrink-0">
              {{ settings.t('NOW', 'SAAT INI') }}
            </span>
            <div class="flex-1 h-2.5 rounded-[4px] bg-white/[0.05] overflow-hidden">
              <div
                v-if="actualBarPct > 0"
                class="h-full rounded-[4px] transition-all duration-500 ease-signal"
                :style="{ width: `${actualBarPct.toFixed(1)}%`, ...nowBarPatternStyle }"
              />
            </div>
          </div>

          <div class="flex items-center gap-2.5">
            <span class="w-16 text-left font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-muted shrink-0">
              {{ settings.t('SUPPORTS', 'KAPASITAS') }}
            </span>
            <div class="flex-1 h-2.5 rounded-[4px] bg-white/[0.03] overflow-hidden">
              <div
                v-if="expectedBarPct > 0"
                class="h-full rounded-[4px] border border-dashed border-[#CBD5E1]/75 bg-white/[0.07] transition-all duration-500 ease-signal"
                :style="{ width: `${expectedBarPct.toFixed(1)}%` }"
              />
            </div>
          </div>
        </div>

        <p class="font-sans text-[11.5px] leading-[1.55] text-ink-muted">
          {{ settings.t('Measured over about 500 m (this area + 6 neighbors). A label is given only when the gap is bigger than chance.', 'Diukur dalam sekitar 500 m (area ini + 6 tetangga). Label hanya diberikan jika selisihnya melampaui variasi acak.') }}
        </p>
      </div>

      <!-- WHY THIS LABEL -->
      <div class="pt-4 border-t border-white/10 space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <p class="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            <BarChart3 class="w-3.5 h-3.5 text-ink-muted" />
            <span>{{ settings.homeCopy.value.mapPage.drivesTitle }}</span>
          </p>
          <span class="font-mono text-[8.5px] uppercase tracking-[0.08em] text-ink-muted/80">
            {{ settings.t('TOP 3 FACTORS', '3 FAKTOR UTAMA') }}
          </span>
        </div>

        <p class="font-sans text-[13.5px] leading-[1.55] text-ink-secondary">
          {{ settings.t('Strongest factor:', 'Faktor terkuat:') }}
          <strong class="font-semibold text-ink-primary">{{ biggestPushText }}.</strong>
        </p>

        <!-- 3 Diverging Center-Axis Directional Bars with Bright Unmistakable Midpoint Divider -->
        <div class="relative pt-3 pb-1">
          <!-- Continuous Bright Center Baseline Spanning Across All 3 Bars -->
          <span
            class="pointer-events-none absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-[1.5px] bg-gradient-to-b from-white/55 via-[#E2E8F0]/80 to-white/55 shadow-[0_0_8px_rgba(248,250,252,0.45)] z-10"
            aria-hidden="true"
          />
          <span
            class="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-1.5 px-1.5 py-0.2 rounded bg-[#141C28] border border-white/25 font-mono text-[7.5px] uppercase tracking-[0.1em] text-[#E2E8F0] z-20"
            aria-hidden="true"
          >
            BASE
          </span>

          <ul class="space-y-3.5 relative">
            <li
              v-for="(factor, fi) in p.factors"
              :key="fi"
              class="space-y-1.5"
            >
              <div class="area-factor-pill relative z-20 inline-flex items-center gap-1.5 pr-2 bg-[#10151E]/90 rounded font-sans text-[12.5px] text-ink-primary">
                <ArrowUpRight
                  v-if="factorDirection(factor) === 'up'"
                  class="w-3.5 h-3.5 text-mint shrink-0"
                  :stroke-width="2.4"
                />
                <ArrowDownRight
                  v-else
                  class="w-3.5 h-3.5 shrink-0"
                  :class="p.label === 'not_enough_demand' ? 'text-[#94A3B8]' : 'text-signal-amber'"
                  :stroke-width="2.4"
                />
                <span>{{ settings.translateFactor(factor.text) }}</span>
              </div>

              <!-- Centered-midpoint balance bar with bright glowing center divider -->
              <div class="grid grid-cols-2 items-center h-2.5 rounded-full bg-white/[0.06] border border-white/[0.08] overflow-visible relative">
                <!-- Bright crisp center tick protruding cleanly above & below bar -->
                <span
                  class="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-1 -bottom-1 w-[2.5px] rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)] z-20"
                  aria-hidden="true"
                />

                <div class="h-full flex justify-end overflow-hidden rounded-l-full">
                  <div
                    v-if="factorDirection(factor) === 'down'"
                    class="h-full rounded-l-full transition-all duration-500"
                    :class="p.label === 'not_enough_demand' ? 'bg-[#94A3B8]' : 'bg-signal-amber'"
                    :style="{ width: `${FACTOR_BAR_WIDTH_PCT}%` }"
                  />
                </div>

                <div class="h-full flex justify-start overflow-hidden rounded-r-full">
                  <div
                    v-if="factorDirection(factor) === 'up'"
                    class="h-full rounded-r-full bg-mint transition-all duration-500"
                    :style="{ width: `${FACTOR_BAR_WIDTH_PCT}%` }"
                  />
                </div>
              </div>
            </li>
          </ul>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div class="flex items-center gap-3 font-mono text-[9px] uppercase tracking-[0.08em] text-ink-muted">
            <span class="inline-flex items-center gap-1">
              <span
                class="w-2 h-2 rounded-[2px]"
                :class="p.label === 'not_enough_demand' ? 'bg-[#94A3B8]' : 'bg-signal-amber'"
              />
              {{ settings.t('LOWERS DEMAND', 'MENURUNKAN PERMINTAAN') }}
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="w-2 h-2 rounded-[2px] bg-mint" />
              {{ settings.t('RAISES DEMAND', 'MENAIKKAN PERMINTAAN') }}
            </span>
          </div>
          <span class="font-mono text-[8.5px] uppercase tracking-[0.06em] text-ink-muted/80">
            {{ settings.t('DIRECTION ONLY', 'HANYA ARAH') }}
          </span>
        </div>

        <p class="font-sans text-[11.5px] leading-[1.55] text-ink-muted">
          {{ settings.t('These factors explain the estimated demand at this spot, not the label itself. Arrows show direction only, not amounts. Factors come from open data on residents, shops, hotels, campuses, offices, schools, health facilities and transit.', 'Faktor ini menjelaskan perkiraan permintaan di titik ini, bukan labelnya. Panah hanya menunjukkan arah, bukan besaran. Faktor berasal dari data terbuka penduduk, toko, hotel, kampus, kantor, sekolah, fasilitas kesehatan, dan transit.') }}
        </p>
      </div>

      <!-- PHASE 2 COMING SOON: BEST FIT BY BUSINESS TYPE -->
      <div class="pt-4 border-t border-white/10">
        <div class="rounded-xl bg-white/[0.02] border border-dashed border-[#334155]/90 p-4 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#94A3B8]">
              <Store class="w-3.5 h-3.5 text-[#64748B]" />
              <span>{{ settings.t('BEST FIT BY BUSINESS TYPE', 'KECOCOKAN JENIS USAHA') }}</span>
            </span>
            <div class="flex items-center gap-1.5 shrink-0">
              <span class="px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/10 font-mono text-[8px] text-[#94A3B8]">
                P2
              </span>
              <span class="px-2 py-0.5 rounded-full bg-signal-amber/10 border border-signal-amber/45 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-signal-amber">
                {{ settings.t('COMING SOON', 'SEGERA HADIR') }}
              </span>
            </div>
          </div>

          <p class="font-sans text-[12.5px] text-[#CBD5E1] leading-snug">
            {{ settings.t('Coffee shop:', 'Kedai kopi:') }} <strong class="font-semibold text-ink-primary">{{ localizedLabelInfo.title.toLowerCase() }}</strong>
            · {{ settings.t('Eatery:', 'Warung makan:') }} <span class="text-[#94A3B8]">{{ settings.t('coming soon.', 'segera hadir.') }}</span>
          </p>

          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0B0F16]/85 border border-white/[0.07]">
              <span class="inline-flex items-center gap-2 font-sans text-[12px] text-ink-primary">
                <Coffee class="w-3.5 h-3.5 text-mint" />
                <span>{{ settings.t('Coffee shop', 'Kedai kopi') }}</span>
              </span>
              <UiLabelBadge :label="p.label" size="sm" uppercase />
            </div>

            <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0B0F16]/60 border border-dashed border-[#334155]/80">
              <span class="inline-flex items-center gap-2 font-sans text-[12px] text-[#94A3B8]">
                <UtensilsCrossed class="w-3.5 h-3.5 text-[#64748B]" />
                <span>{{ settings.t('Eatery', 'Warung makan') }}</span>
              </span>
              <span class="px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/10 font-mono text-[8.5px] uppercase text-[#94A3B8]">
                {{ settings.t('PENDING MODEL', 'MENUNGGU MODEL') }}
              </span>
            </div>
          </div>

          <p class="font-sans text-[11px] leading-[1.5] text-[#64748B]">
            {{ settings.t('Ranks business types by supply vs demand once Eatery launches, not by predicted profit.', 'Mengurutkan jenis usaha berdasarkan pasokan vs permintaan saat Warung makan rilis, bukan prediksi laba.') }}
          </p>
        </div>
      </div>

      <!-- PHASE 2 COMING SOON: WALKING REACH -->
      <div class="rounded-xl bg-white/[0.02] border border-dashed border-[#334155]/90 p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#94A3B8]">
            <Footprints class="w-3.5 h-3.5 text-[#64748B]" />
            <span>{{ settings.t('WALKING REACH', 'JANGKAUAN JALAN KAKI') }}</span>
          </span>
          <div class="flex items-center gap-1.5 shrink-0">
            <span class="px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/10 font-mono text-[8px] text-[#94A3B8]">
              P2
            </span>
            <span class="px-2 py-0.5 rounded-full bg-signal-amber/10 border border-signal-amber/45 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-signal-amber">
              {{ settings.t('COMING SOON', 'SEGERA HADIR') }}
            </span>
          </div>
        </div>

        <p class="font-sans text-[12.5px] text-[#CBD5E1] leading-snug">
          {{ settings.t('Coffee shops reachable within a 5-minute walk along streets.', 'Kedai kopi yang dapat dijangkau dalam 5 menit berjalan kaki menyusuri jalan.') }}
        </p>

        <!-- Wireframe-inspired Mini Dashed Walking-Reach Hex Diagram -->
        <div class="relative h-[86px] rounded-xl bg-[#0A0E14] border border-white/[0.08] overflow-hidden flex items-center justify-center">
          <svg
            class="w-full h-full"
            viewBox="0 0 320 86"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <!-- Subtle street grid strokes -->
            <g stroke="rgba(148, 163, 184, 0.14)" stroke-width="1">
              <line x1="18" y1="86" x2="128" y2="0" />
              <line x1="65" y1="86" x2="215" y2="0" />
              <line x1="185" y1="86" x2="305" y2="0" />
              <line x1="0" y1="22" x2="320" y2="66" />
              <line x1="0" y1="62" x2="320" y2="26" />
            </g>
            <!-- Outer 5-minute walking reach dashed hexagon -->
            <polygon
              points="160,10 198,27 198,59 160,76 122,59 122,27"
              fill="rgba(100, 116, 139, 0.16)"
              stroke="#94A3B8"
              stroke-width="1.4"
              stroke-dasharray="4 3"
            />
            <!-- Inner selected area hexagon -->
            <polygon
              points="160,29 175,36 175,50 160,57 145,50 145,36"
              fill="#1E293B"
              stroke="#CBD5E1"
              stroke-width="1.5"
            />
          </svg>
          <span class="absolute top-2 left-2.5 px-2 py-0.5 rounded bg-[#111722]/90 border border-white/10 font-mono text-[8px] uppercase tracking-[0.1em] text-[#94A3B8]">
            {{ settings.t('5-MIN WALK · SOON', '5 MENIT JALAN · SEGERA') }}
          </span>
        </div>

        <p class="font-sans text-[11px] leading-[1.5] text-[#64748B]">
          {{ settings.t('Follows walkable streets; falls back to the 500 m count.', 'Mengikuti jalur pejalan kaki; kembali ke hitungan 500 m jika tidak tersedia.') }}
        </p>
      </div>

      <!-- PHASE 2 COMING SOON: BREAK-EVEN -->
      <div class="rounded-xl bg-white/[0.02] border border-dashed border-[#334155]/90 p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#94A3B8]">
            <Calculator class="w-3.5 h-3.5 text-[#64748B]" />
            <span>{{ settings.t('BREAK-EVEN', 'BALIK MODAL') }}</span>
          </span>
          <div class="flex items-center gap-1.5 shrink-0">
            <span class="px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/10 font-mono text-[8px] text-[#94A3B8]">
              P2
            </span>
            <span class="px-2 py-0.5 rounded-full bg-signal-amber/10 border border-signal-amber/45 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-signal-amber">
              {{ settings.t('COMING SOON', 'SEGERA HADIR') }}
            </span>
          </div>
        </div>

        <p class="font-sans text-[12.5px] text-[#CBD5E1] leading-snug">
          {{ settings.t('Enter your own prices and costs to see how many cups a day you need.', 'Masukkan harga dan biaya sendiri untuk melihat target cangkir per hari.') }}
        </p>

        <!-- Real Area Context Box (Matches wireframe context preview) -->
        <div class="rounded-xl bg-[#0B0F16]/85 border border-white/[0.08] p-3 space-y-1.5">
          <UiLabelBadge :label="p.label" size="sm" uppercase />
          <p class="font-sans text-[11.5px] text-ink-secondary">
            {{ p.actual_k1 }} {{ settings.t('coffee shops within about 500 m · about', 'kedai kopi dalam sekitar 500 m · kapasitas sekitar') }} {{ expectedFormatted }} {{ settings.t('supported', '') }}
          </p>
        </div>

        <button
          type="button"
          disabled
          class="w-full h-9 rounded-full bg-white/[0.04] border border-white/10 font-sans text-[12px] font-medium text-[#64748B] inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
        >
          <Calculator class="w-3.5 h-3.5" />
          <span>{{ settings.t('Open break-even calculator', 'Buka kalkulator balik modal') }}</span>
        </button>

        <p class="font-sans text-[11px] text-[#64748B]">
          {{ settings.t('Scenario based on your numbers. Ascend does not predict your sales.', 'Skenario berdasarkan angka darimu. Ascend tidak memprediksi penjualanmu.') }}
        </p>
      </div>

      <!-- RENT: one illustrative space (invented, see utils/rentSample.ts) -->
      <div class="rounded-xl bg-white/[0.02] border border-white/10 p-4 space-y-3 pb-4">
        <span class="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#94A3B8]">
          <Tag class="w-3.5 h-3.5 text-[#64748B]" />
          <span>{{ settings.t('RENT', 'SEWA') }}</span>
        </span>

        <template v-if="feature.properties.h3 === RENT_SAMPLE.h3">
          <div v-for="space in RENT_SAMPLE.spaces" :key="space.id" class="space-y-2">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-sans text-[13px] font-semibold text-ink-primary leading-snug">
                {{ settings.t(space.title[0], space.title[1]) }}
              </p>
              <span class="font-sans text-[11px] text-[#94A3B8] shrink-0">
                {{ settings.t('Illustration', 'Ilustrasi') }}
              </span>
            </div>
            <dl class="grid grid-cols-2 gap-2">
              <div class="rent-stat rounded-lg bg-[#0A0E14]/90 border border-white/10 px-3 py-2">
                <dt class="font-sans text-[11px] text-[#94A3B8]">{{ settings.t('Monthly rent', 'Sewa bulanan') }}</dt>
                <dd class="font-sans text-[13px] font-bold text-ink-primary">Rp{{ space.monthlyRentIdr.toLocaleString('id-ID') }}</dd>
              </div>
              <div class="rent-stat rounded-lg bg-[#0A0E14]/90 border border-white/10 px-3 py-2">
                <dt class="font-sans text-[11px] text-[#94A3B8]">{{ settings.t('Space size', 'Luas ruangan') }}</dt>
                <dd class="font-sans text-[13px] font-bold text-ink-primary">{{ space.sizeM2 }} m²</dd>
              </div>
            </dl>
          </div>
        </template>
        <template v-else>
          <p class="font-sans text-[12.5px] text-[#CBD5E1] leading-snug">
            {{ settings.t('No rental data for this area yet.', 'Belum ada data sewa untuk area ini.') }}
          </p>
        </template>
      </div>
    </div>

    <!-- Sticky Bottom Action Bar (Consistent Desktop Proportions) -->
    <div class="shrink-0 px-5 py-3.5 border-t border-white/10 bg-[#0D121A]/95 backdrop-blur-md space-y-2">
      <div class="flex items-center gap-2.5">
        <button
          type="button"
          class="flex-1 h-11 rounded-full font-sans text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-all duration-fast ease-signal cursor-pointer"
          :class="
            saved
              ? 'bg-mint/15 border border-mint text-mint hover:bg-mint/20'
              : 'btn-mint'
          "
          @click="emit('toggleShortlist')"
        >
          <BookmarkCheck v-if="saved" class="w-4 h-4" />
          <Bookmark v-else class="w-4 h-4" />
          <span>{{ saved ? settings.t('Saved', 'Tersimpan') : settings.t('Save to shortlist', 'Simpan ke daftar') }}</span>
        </button>

        <button
          type="button"
          class="h-11 px-3.5 rounded-full bg-white/[0.04] border border-dashed border-[#334155] hover:border-[#64748B] font-sans text-[12px] font-medium text-[#94A3B8] inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          @click="emit('openAsk')"
        >
          <span>{{ settings.t('Ask Ascend', 'Tanya Ascend') }}</span>
          <span class="px-1.5 py-0.5 rounded bg-signal-amber/15 font-mono text-[8px] font-bold uppercase text-signal-amber">
            {{ settings.t('SOON', 'SEGERA') }}
          </span>
        </button>
      </div>

      <p class="text-center font-sans text-[11px] leading-snug text-ink-muted">
        {{ settings.homeCopy.value.mapPage.cardFootnote }}
        <button
          type="button"
          class="underline underline-offset-2 hover:text-ink-primary cursor-pointer"
          @click="emit('openAbout')"
        >
          {{ settings.t('About', 'Tentang') }}
        </button>
      </p>

      <p v-if="limitReached" class="text-center font-sans text-[11.5px] text-signal-amber">
        {{ settings.t('Shortlist is full (max 10 areas). Remove one saved spot first.', 'Daftar pendek penuh (maks 10 area). Hapus satu area terlebih dahulu.') }}
      </p>
      <p v-else-if="!storageAvailable" class="text-center font-sans text-[11px] text-ink-muted">
        {{ settings.t('Browser storage is unavailable; saved picks stay active for this session only.', 'Penyimpanan browser tidak tersedia; pilihan tersimpan hanya aktif selama sesi ini.') }}
      </p>
    </div>
  </div>
</template>
