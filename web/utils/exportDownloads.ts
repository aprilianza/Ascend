import type { ShortlistItem } from '~/composables/useShortlist'
import type { AreaFeature } from '~/types/areas'
import { factorDirection } from '~/types/areas'
import { MAP_LABEL_COPY, computeFeatureCentroid, formatExpectedCount } from '~/utils/mapPatterns'
import type { AscendLocale } from '~/utils/i18nCopy'
import { LABEL_TEXT_BY_LOCALE, formatAreaNameByLocale, translateFactorByLocale } from '~/utils/i18nCopy'

function csvEscape(val: string | number | null | undefined): string {
  const str = String(val ?? '')
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function triggerFileDownload(blob: Blob, filename: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  window.setTimeout(() => {
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, 400)
}

/**
 * Downloads the user's browser-local shortlist as a clean UTF-8 CSV (Excel / Google Sheets / Mobile ready)
 * including Google Maps pin links for on-the-ground field verification.
 */
export function downloadShortlistCsv(items: ShortlistItem[], locale: AscendLocale = 'en'): void {
  if (!items.length) return
  const labels = LABEL_TEXT_BY_LOCALE[locale]
  const headers =
    locale === 'id'
      ? [
          'No',
          'Kecamatan',
          'Label Peluang',
          'Kedai Kopi (~500 m)',
          'Perkiraan Daya Dukung (~500 m)',
          'Selisih Ruang',
          'Latitude',
          'Longitude',
          'Tautan Google Maps',
          'Catatan',
        ]
      : [
          'No',
          'District',
          'Label',
          'Coffee Shops (~500 m)',
          'Estimated Demand (~500 m)',
          'Room Balance',
          'Latitude',
          'Longitude',
          'Google Maps Link',
          'Note',
        ]

  const noteText =
    locale === 'id'
      ? 'Perkiraan data terbuka. Verifikasi sewa, zonasi, dan izin di lapangan.'
      : 'Open-data estimate. Verify rent, zoning, and permits on-site.'

  const rows = items.map((item, idx) => {
    const [lng, lat] = item.center
    const gap = (item.expected_k1 - item.actual_k1).toFixed(1)
    const mapsUrl = `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`
    return [
      idx + 1,
      item.kecamatan || (locale === 'id' ? 'Area tanpa nama' : 'Unnamed area'),
      labels[item.label]?.title ?? MAP_LABEL_COPY[item.label].title,
      item.actual_k1,
      formatExpectedCount(item.expected_k1),
      Number(gap) >= 0 ? `+${gap}` : gap,
      lat.toFixed(6),
      lng.toFixed(6),
      mapsUrl,
      noteText,
    ]
      .map(csvEscape)
      .join(',')
  })

  // UTF-8 BOM so Microsoft Excel & mobile spreadsheets display punctuation cleanly
  const csvContent = `\uFEFF${[headers.map(csvEscape).join(','), ...rows].join('\r\n')}\r\n`
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const dateStamp = new Date().toISOString().slice(0, 10)
  triggerFileDownload(blob, `ascend-shortlist-${dateStamp}.csv`)
}

/**
 * Downloads a single selected area's field-check brief as a clean readable text note
 * (district, label, supply vs demand counts, top 3 SHAP drivers, Google Maps link, and honest disclaimer).
 */
export function downloadAreaBrief(feature: AreaFeature, locale: AscendLocale = 'en'): void {
  const p = feature.properties
  const [lng, lat] = computeFeatureCentroid(feature)
  const district = p.kecamatan || (locale === 'id' ? 'Area tanpa nama' : 'Unnamed area')
  const areaTitle = formatAreaNameByLocale(p.area_name, locale)
  const labelTitle = LABEL_TEXT_BY_LOCALE[locale][p.label].title
  const expected = formatExpectedCount(p.expected_k1)
  const mapsUrl = `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`

  const driverLines = p.factors.map((f, idx) => {
    const arrow = factorDirection(f) === 'up' ? '↑' : '↓'
    const dirLabel =
      factorDirection(f) === 'up'
        ? locale === 'id' ? 'menaikkan permintaan' : 'raises demand'
        : locale === 'id' ? 'menurunkan permintaan' : 'lowers demand'
    return `  ${idx + 1}. ${arrow} ${translateFactorByLocale(f.text, locale)} (${dirLabel})`
  })

  const lines =
    locale === 'id'
      ? [
          `ASCEND — RINGKASAN SURVEI LAPANGAN AREA`,
          `========================================`,
          `Kecamatan     : ${district} (${areaTitle})`,
          `Label Peluang : ${labelTitle.toUpperCase()}`,
          `Keyakinan Data: ${p.confidence === 'low' ? 'Keyakinan rendah (perlu cek ekstra di lapangan)' : 'Normal'}`,
          ``,
          `PASOKAN VS PERMINTAAN (~500 M)`,
          `  - Kedai kopi aktif (~500 m) : ${p.actual_k1} (${p.actual} tepat di titik ini)`,
          `  - Perkiraan daya dukung     : ~${expected} (~${formatExpectedCount(p.expected)} di titik ini)`,
          ``,
          `3 FAKTOR PENGGERAK PERMINTAAN UTAMA (ARAH SAJA)`,
          ...driverLines,
          ``,
          `KOORDINAT & NAVIGASI`,
          `  - Koordinat   : ${lat.toFixed(6)}, ${lng.toFixed(6)}`,
          `  - Google Maps : ${mapsUrl}`,
          ``,
          `CATATAN PENTING`,
          `  Perkiraan berbasis data terbuka (OpenStreetMap, Overture Maps, WorldPop).`,
          `  Bukan saran keuangan atau jaminan laba. Cek sewa, zonasi, izin, dan pedagang`,
          `  informal secara langsung sebelum menyewa tempat.`,
        ]
      : [
          `ASCEND — AREA FIELD-CHECK BRIEF`,
          `========================================`,
          `District        : ${district} (${areaTitle})`,
          `Market Room     : ${labelTitle.toUpperCase()}`,
          `Data Confidence : ${p.confidence === 'low' ? 'Low confidence (verify extra carefully on-site)' : 'Normal'}`,
          ``,
          `SUPPLY VS DEMAND (~500 M)`,
          `  - Coffee shops within ~500 m : ${p.actual_k1} (${p.actual} right in this spot)`,
          `  - Demand typically supports  : ~${expected} (~${formatExpectedCount(p.expected)} in this spot)`,
          ``,
          `TOP 3 DEMAND DRIVERS (DIRECTION ONLY)`,
          ...driverLines,
          ``,
          `COORDINATES & NAVIGATION`,
          `  - Coordinates : ${lat.toFixed(6)}, ${lng.toFixed(6)}`,
          `  - Google Maps : ${mapsUrl}`,
          ``,
          `IMPORTANT NOTE`,
          `  Estimate based on open data (OpenStreetMap, Overture Maps, WorldPop).`,
          `  Not financial advice or a profit guarantee. Check rent, zoning, permits,`,
          `  and informal stalls directly on-site before signing a lease.`,
        ]

  const slug = district.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'area'
  const blob = new Blob([`${lines.join('\r\n')}\r\n`], { type: 'text/plain;charset=utf-8;' })
  triggerFileDownload(blob, `ascend-${slug}-brief.txt`)
}
