import useSWR from 'swr'

export const fetcher = (url) => fetch(url).then((r) => {
  if (!r.ok) throw new Error(`Failed to load ${url}`)
  return r.json()
})

export const FUEL_COLORS = {
  Coal: '#4a4540', Gas: '#c4a15a', Nuclear: '#1f6f6a', Hydro: '#7d9a78',
  Wind: '#3d7ea6', Solar: '#e39b2b', Bioenergy: '#8a6f4d', Other: '#b9b4aa',
}
export const FUELS = Object.keys(FUEL_COLORS)
export const COLORS = { clean: '#7fd6a0', fossil: '#c4a15a', windsolar: '#3d9fd6', a: '#f4f4e4', b: '#e39b2b' }

export const useIndex = () => useSWR('/data/index.json', fetcher)
export const useSummary = () => useSWR('/data/summary.json', fetcher)
export const usePlace = (slug) => useSWR(!slug || slug === 'world' ? '/data/world.json' : `/data/countries/${slug}.json`, fetcher)

export const isNum = (v) => typeof v === 'number' && Number.isFinite(v)
export const firstIdx = (arr = []) => arr.findIndex(isNum)
export const lastIdx = (arr = []) => { for (let i = arr.length - 1; i >= 0; i--) if (isNum(arr[i])) return i; return -1 }

// first/last valid point of a series aligned to years -> {first:{year,value}, last:{year,value}} | null
export const span = (years = [], arr = []) => {
  const a = firstIdx(arr), b = lastIdx(arr)
  if (a < 0 || b < 0 || a === b) return null
  return { first: { year: years[a], value: arr[a] }, last: { year: years[b], value: arr[b] } }
}

export const fmt = (v, d = 0) => (isNum(v) ? v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : 'n/a')
export const pct = (v, d = 0) => (isNum(v) ? `${v.toFixed(d)}%` : 'n/a')
export const fmtBig = (v) => {
  if (!isNum(v)) return 'n/a'
  const a = Math.abs(v)
  if (a >= 1e12) return `${(v / 1e12).toFixed(1)}T`
  if (a >= 1e9) return `${(v / 1e9).toFixed(1)}B`
  if (a >= 1e6) return `${(v / 1e6).toFixed(1)}M`
  if (a >= 1e3) return `${(v / 1e3).toFixed(1)}K`
  return v.toFixed(0)
}
export const possessive = (n) => (n === 'World' ? "the world's" : `${n}'s`)
export const poss = (n) => (n === 'World' ? 'the world' : n)
