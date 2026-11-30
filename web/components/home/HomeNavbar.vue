<script setup lang="ts">
import { ArrowRight, BookOpen, Compass, LayoutGrid, Map as MapIcon, Menu, Settings, Sparkles, Users, X } from 'lucide-vue-next'
import type { InfoModalTab } from '~/components/home/HomeInfoModal.vue'

const props = withDefaults(
  defineProps<{
    activeSection?: string
  }>(),
  {
    activeSection: '',
  },
)

const emit = defineEmits<{
  openSettings: []
  openModal: [tab: InfoModalTab]
}>()

const settings = useAscendSettings()
const copy = computed(() => settings.homeCopy.value)
const { fitReady, isCompact, homeZoom, HOME_DESIGN_WIDTH } = useDesktopFit()

const isScrolled = ref(false)
const hoveredNavId = ref<string | null>(null)
const mobileMenuOpen = ref(false)

const navIconMeta = computed<Record<string, { icon: typeof Compass; hint: string }>>(() => ({
  'cara-kerja': { icon: Compass, hint: settings.t('4 open-data steps', '4 langkah data terbuka') },
  fitur: { icon: LayoutGrid, hint: settings.t('Map & area tools', 'Alat peta & area') },
  tentang: { icon: Users, hint: settings.t('Team Rosun Gank', 'Tim Rosun Gank') },
}))

function handleScroll() {
  isScrolled.value = window.scrollY > 24
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && mobileMenuOpen.value) {
    mobileMenuOpen.value = false
  }
}

onMounted(() => {
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <header
    class="fixed inset-x-0 z-50 pointer-events-none"
    :style="{
      top: fitReady && isCompact
        ? `${Math.max(8, Math.round(16 * homeZoom))}px`
        : 'max(10px, env(safe-area-inset-top, 0px))',
    }"
  >
    <div
      class="px-3 md:px-6"
      :style="fitReady && isCompact ? { width: `${HOME_DESIGN_WIDTH}px`, zoom: String(homeZoom) } : undefined"
    >
      <nav
        aria-label="Primary navigation"
        class="pointer-events-auto mx-auto max-w-frame h-[54px] md:h-[62px] px-3.5 md:px-6 rounded-full flex items-center justify-between gap-2 transition-all duration-mid ease-signal backdrop-blur-md"
        :class="
          isScrolled || mobileMenuOpen
            ? 'bg-[#161A21]/95 border border-[#34404F] shadow-[0_12px_40px_rgba(0,0,0,0.55)]'
            : 'bg-[#161A21]/85 border border-[#232836]'
        "
      >
        <!-- Left: Brand -->
        <div class="flex items-center gap-3 md:gap-4 min-w-0 shrink-0">
          <NuxtLink
            to="/"
            class="inline-flex items-center gap-2 md:gap-2.5 group shrink-0"
            aria-label="Ascend Home"
            @click="mobileMenuOpen = false"
          >
            <UiAscendMark
              :size="28"
              class="w-6 h-6 md:w-7 md:h-7 transition-all duration-mid ease-signal group-hover:-translate-y-0.5 group-hover:scale-105 group-hover:drop-shadow-[0_0_10px_rgba(16,185,129,0.55)]"
            />
            <span class="font-display font-bold text-[14.5px] md:text-[16px] tracking-[0.06em] text-ink-primary">
              {{ copy.navbar.brand }}
            </span>
          </NuxtLink>
        </div>

        <!-- Right: Desktop Icon Nav + Settings + CTA | Mobile Compact Controls + Menu -->
        <div class="flex items-center gap-1.5 md:gap-2 shrink-0">
          <!-- Desktop-Only 3 Icon Navigation Links (Reflowed into Mobile Menu on < md) -->
          <div class="hidden md:flex items-center gap-1.5 mr-1">
            <div
              v-for="link in copy.navbar.links"
              :key="link.id"
              class="relative"
              @mouseenter="hoveredNavId = link.id"
              @mouseleave="hoveredNavId = null"
            >
              <a
                :href="link.href"
                :aria-label="link.label"
                :title="link.label"
                class="relative inline-flex items-center justify-center w-[38px] h-[38px] rounded-full border transition-all duration-fast ease-signal"
                :class="
                  props.activeSection === link.id
                    ? 'border-mint/70 bg-mint/15 text-[#00E5A8] shadow-[0_0_14px_rgba(16,185,129,0.28)]'
                    : 'border-[#273240] bg-[#0E1319]/80 text-ink-secondary hover:border-[#00E5A8]/65 hover:text-[#00E5A8] hover:bg-[#132224]/90'
                "
                @focus="hoveredNavId = link.id"
                @blur="hoveredNavId = null"
              >
                <component
                  :is="navIconMeta[link.id]?.icon ?? Compass"
                  class="w-4 h-4"
                  :stroke-width="1.9"
                />
                <span
                  v-if="props.activeSection === link.id"
                  class="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#00E5A8]"
                />
              </a>

              <Transition
                enter-active-class="transition duration-150 ease-signal"
                enter-from-class="opacity-0 -translate-y-1 scale-95"
                enter-to-class="opacity-100 translate-y-0 scale-100"
                leave-active-class="transition duration-120 ease-signal"
                leave-from-class="opacity-100 translate-y-0 scale-100"
                leave-to-class="opacity-0 -translate-y-1 scale-95"
              >
                <div
                  v-if="hoveredNavId === link.id"
                  role="tooltip"
                  class="pointer-events-none absolute top-[calc(100%+10px)] left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-xl bg-[#091518]/95 border border-[#224742] backdrop-blur-md shadow-[0_12px_28px_rgba(0,0,0,0.72)] whitespace-nowrap text-center"
                >
                  <span
                    class="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#091518] border-l border-t border-[#224742]"
                    aria-hidden="true"
                  />
                  <span class="block font-sans text-[11.5px] font-semibold text-ink-primary leading-tight">
                    {{ link.label }}
                  </span>
                  <span
                    v-if="navIconMeta[link.id]?.hint"
                    class="block font-mono text-[8.5px] uppercase tracking-[0.08em] text-[#34D399] mt-0.5"
                  >
                    {{ navIconMeta[link.id]?.hint }}
                  </span>
                </div>
              </Transition>
            </div>
          </div>

          <!-- Settings Icon Button (Both Mobile & Desktop) -->
          <div
            class="relative md:mr-1"
            @mouseenter="hoveredNavId = 'settings'"
            @mouseleave="hoveredNavId = null"
          >
            <button
              type="button"
              :aria-label="settings.settingsCopy.value.navTooltip"
              :title="settings.settingsCopy.value.navTooltip"
              class="relative inline-flex items-center justify-center w-9 h-9 md:w-[38px] md:h-[38px] rounded-full border border-[#273240] bg-[#0E1319]/80 text-ink-secondary hover:border-[#00E5A8]/65 hover:text-[#00E5A8] hover:bg-[#132224]/90 transition-all duration-fast ease-signal cursor-pointer"
              @focus="hoveredNavId = 'settings'"
              @blur="hoveredNavId = null"
              @click="mobileMenuOpen = false; emit('openSettings')"
            >
              <Settings class="w-4 h-4" :stroke-width="1.9" />
              <span
                class="absolute -bottom-1 -right-0.5 px-1 rounded-full bg-[#102721] border border-mint/50 font-mono text-[7px] font-bold uppercase text-mint leading-[12px]"
              >
                {{ settings.locale.value }}
              </span>
            </button>

            <Transition
              enter-active-class="transition duration-150 ease-signal"
              enter-from-class="opacity-0 -translate-y-1 scale-95"
              enter-to-class="opacity-100 translate-y-0 scale-100"
              leave-active-class="transition duration-120 ease-signal"
              leave-from-class="opacity-100 translate-y-0 scale-100"
              leave-to-class="opacity-0 -translate-y-1 scale-95"
            >
              <div
                v-if="hoveredNavId === 'settings'"
                role="tooltip"
                class="hidden md:block pointer-events-none absolute top-[calc(100%+10px)] left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-xl bg-[#091518]/95 border border-[#224742] backdrop-blur-md shadow-[0_12px_28px_rgba(0,0,0,0.72)] whitespace-nowrap text-center"
              >
                <span
                  class="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#091518] border-l border-t border-[#224742]"
                  aria-hidden="true"
                />
                <span class="block font-sans text-[11.5px] font-semibold text-ink-primary leading-tight">
                  {{ settings.settingsCopy.value.navTooltip }}
                </span>
                <span class="block font-mono text-[8.5px] uppercase tracking-[0.08em] text-[#34D399] mt-0.5">
                  {{ settings.settingsCopy.value.navTooltipHintHome }}
                </span>
              </div>
            </Transition>
          </div>

          <!-- Primary Mint Map CTA (Icon-Only Beside Hamburger on Mobile, Full Pill on Desktop) -->
          <div
            class="relative"
            @mouseenter="hoveredNavId = 'open-map'"
            @mouseleave="hoveredNavId = null"
          >
            <NuxtLink
              to="/map"
              :aria-label="copy.navbar.cta"
              :title="copy.navbar.cta"
              class="btn-mint w-9 h-9 md:w-auto md:h-10 p-0 md:px-5 text-[12px] md:text-[13.5px] whitespace-nowrap group shadow-[0_0_24px_rgba(16,185,129,0.45)]"
              @focus="hoveredNavId = 'open-map'"
              @blur="hoveredNavId = null"
              @click="mobileMenuOpen = false"
            >
              <MapIcon class="w-4 h-4 md:hidden" :stroke-width="2.2" />
              <span class="hidden md:inline">{{ copy.navbar.cta }}</span>
              <ArrowRight
                class="hidden md:inline-block w-4 h-4 transition-transform duration-fast ease-signal group-hover:translate-x-0.5"
                :stroke-width="2.2"
              />
            </NuxtLink>
          </div>

          <!-- Mobile-Only Menu Toggle Button -->
          <button
            type="button"
            :aria-label="mobileMenuOpen ? settings.t('Close menu', 'Tutup menu') : settings.t('Open menu', 'Buka menu')"
            :aria-expanded="mobileMenuOpen"
            class="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border transition-all cursor-pointer"
            :class="
              mobileMenuOpen
                ? 'border-mint bg-mint/15 text-mint'
                : 'border-[#273240] bg-[#0E1319]/85 text-ink-primary'
            "
            @click="mobileMenuOpen = !mobileMenuOpen"
          >
            <X v-if="mobileMenuOpen" class="w-4 h-4" :stroke-width="2.1" />
            <Menu v-else class="w-4 h-4" :stroke-width="2.1" />
          </button>
        </div>
      </nav>

      <!-- Mobile Glass Dropdown Menu (Exact Desktop Luhur Signal Styling) -->
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 -translate-y-2 scale-[0.98]"
        enter-to-class="opacity-100 translate-y-0 scale-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100 translate-y-0 scale-100"
        leave-to-class="opacity-0 -translate-y-2 scale-[0.98]"
      >
        <div
          v-if="mobileMenuOpen"
          class="md:hidden pointer-events-auto mt-2.5 rounded-2xl bg-[#101620]/96 backdrop-blur-xl border border-[#2C3A4C] shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-3 space-y-2"
        >
          <div class="grid grid-cols-1 gap-1.5">
            <a
              v-for="link in copy.navbar.links"
              :key="`m-${link.id}`"
              :href="link.href"
              class="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-between gap-3 transition-colors"
              :class="props.activeSection === link.id ? 'border-mint/50 text-mint bg-mint/10' : 'text-ink-primary'"
              @click="mobileMenuOpen = false"
            >
              <span class="inline-flex items-center gap-3">
                <component :is="navIconMeta[link.id]?.icon ?? Compass" class="w-4 h-4 text-mint shrink-0" />
                <span class="font-sans text-[14px] font-semibold">{{ link.label }}</span>
              </span>
              <span class="font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-muted">
                {{ navIconMeta[link.id]?.hint }}
              </span>
            </a>

            <button
              type="button"
              class="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-between gap-3 text-left text-ink-primary cursor-pointer"
              @click="mobileMenuOpen = false; emit('openModal', 'labels')"
            >
              <span class="inline-flex items-center gap-3">
                <BookOpen class="w-4 h-4 text-mint shrink-0" />
                <span class="font-sans text-[14px] font-semibold">
                  {{ settings.t('About Ascend', 'Tentang Ascend') }}
                </span>
              </span>
              <span class="font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-muted">
                {{ settings.t('Methodology & data', 'Metodologi & data') }}
              </span>
            </button>
          </div>

          <!-- Direct Calm Animations Switch on Mobile Menu -->
          <div class="pt-2 border-t border-white/10">
            <button
              type="button"
              role="switch"
              :aria-checked="settings.calmMotion.value"
              class="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-[#0A0F16] border border-white/10 flex items-center justify-between gap-3 cursor-pointer"
              @click="settings.setCalmMotion(!settings.calmMotion.value)"
            >
              <span class="inline-flex items-center gap-2.5">
                <Sparkles class="w-4 h-4 text-mint shrink-0" />
                <span class="font-sans text-[13px] font-semibold text-ink-primary">
                  {{ settings.settingsCopy.value.calmMotionLabel }}
                </span>
              </span>
              <span
                class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
                :class="settings.calmMotion.value ? 'bg-mint' : 'bg-white/15'"
              >
                <span
                  class="inline-block h-4 w-4 rounded-full bg-white shadow transition-transform"
                  :class="settings.calmMotion.value ? 'translate-x-[22px]' : 'translate-x-[4px]'"
                />
              </span>
            </button>
          </div>
        </div>
      </Transition>
    </div>
  </header>
</template>
