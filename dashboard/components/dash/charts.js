"use client"
import React, { useMemo, useState } from 'react'
import { Area, AreaChart, Line, LineChart, ScatterChart, Scatter, ZAxis, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, ReferenceDot } from 'recharts'
import { Panel, Toggle, Empty, ChartTip } from './panel'
import { FUELS, FUEL_COLORS, COLORS, isNum, span, fmt, pct, possessive, poss, fmtBig } from '@/lib/data'

const AX = { tickLine: false, axisLine: false, tick: { fill: '#837e77', fontSize: 11 } }
const GRID = <CartesianGrid vertical={false} stroke='#ffffff' strokeOpacity={0.08} />
const legendStyle = { fontSize: 12, color: '#cfcfc0' }
const hasData = (arr) => (arr || []).some(isNum)

// ---------- generation mix ----------
export const MixChart = ({ place }) => {
  const [mode, setMode] = useState('twh')
  const fuels = FUELS.filter((f) => hasData(place.generation?.[f]))
  const data = useMemo(() => place.years.map((y, i) => {
    const row = { year: y }
    const tot = fuels.reduce((s, f) => s + (place.generation[f][i] || 0), 0)
    fuels.forEach((f) => {
      const v = place.generation[f][i]
      row[f] = !isNum(v) ? 0 : mode === 'share' ? (tot > 0 ? (v / tot) * 100 : 0) : v
    })
    return row
  }), [place, mode, fuels.join()])

  const t = span(place.years, place.totalTWh)
  const c = span(place.years, place.cleanShare)
  let takeaway = null
  if (t && c) takeaway = `${possessive(place.name)} power supply grew from ${fmt(t.first.value)} TWh in ${t.first.year} to ${fmt(t.last.value)} TWh in ${t.last.year} (${(t.last.value / t.first.value).toFixed(2)}x), and clean sources went from ${pct(c.first.value)} to ${pct(c.last.value)} of it.`
  return (
    <Panel title='Where the electricity comes from' takeaway={takeaway}
      controls={<Toggle label='Chart units' value={mode} onChange={setMode} options={[{ value: 'twh', label: 'TWh' }, { value: 'share', label: '% of mix' }]} />}>
      {!fuels.length ? <Empty /> : (
        <div className='h-[320px] sm:h-[380px]' role='img' aria-label={`Stacked area chart of ${place.name} electricity generation by fuel`}>
          <ResponsiveContainer>
            <AreaChart data={data} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
              {GRID}
              <XAxis dataKey='year' {...AX} minTickGap={24} />
              <YAxis {...AX} tickFormatter={(v) => (mode === 'share' ? `${v}%` : fmtBig(v))} domain={mode === 'share' ? [0, 100] : [0, 'auto']} />
              <Tooltip content={<ChartTip unit={mode === 'share' ? '%' : ' TWh'} />} />
              <Legend wrapperStyle={legendStyle} />
              {fuels.map((f) => (
                <Area key={f} type='monotone' dataKey={f} name={f} stackId='1' stroke={FUEL_COLORS[f]} fill={FUEL_COLORS[f]} fillOpacity={0.9} strokeWidth={0.5} isAnimationActive={false} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  )
}

// ---------- shares ----------
export const ShareLines = ({ place }) => {
  const data = place.years.map((y, i) => ({ year: y, clean: place.cleanShare?.[i] ?? null, fossil: place.fossilShare?.[i] ?? null, ws: place.windSolarShare?.[i] ?? null }))
  const c = span(place.years, place.cleanShare)
  const w = span(place.years, place.windSolarShare)
  const f = span(place.years, place.fossilShare)
  let takeaway = null
  if (c) takeaway = `Clean electricity went from ${pct(c.first.value)} to ${pct(c.last.value)} of ${possessive(place.name)} power between ${c.first.year} and ${c.last.year}` + (w ? `, while wind and solar alone rose from ${pct(w.first.value)} to ${pct(w.last.value)}.` : '.') + (f ? ` Fossil fuels moved from ${pct(f.first.value)} to ${pct(f.last.value)}.` : '')
  return (
    <Panel title='Clean vs fossil share of electricity' takeaway={takeaway}>
      {!hasData(place.cleanShare) ? <Empty /> : (
        <div className='h-[300px]' role='img' aria-label='Line chart of clean, fossil, and wind plus solar share over time'>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              {GRID}
              <XAxis dataKey='year' {...AX} minTickGap={24} />
              <YAxis {...AX} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
              <Tooltip content={<ChartTip unit='%' />} />
              <Legend wrapperStyle={legendStyle} />
              <Line dataKey='clean' name='Clean' stroke={COLORS.clean} strokeWidth={2.5} dot={false} connectNulls isAnimationActive={false} />
              <Line dataKey='fossil' name='Fossil' stroke={COLORS.fossil} strokeWidth={2.5} dot={false} connectNulls isAnimationActive={false} />
              <Line dataKey='ws' name='Wind + solar' stroke={COLORS.windsolar} strokeWidth={2.5} dot={false} connectNulls isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  )
}

// ---------- demand ----------
export const DemandChart = ({ place }) => {
  const data = place.years.map((y, i) => ({ year: y, gen: place.totalTWh?.[i] ?? null, demand: place.demandTWh?.[i] ?? null }))
  const t = span(place.years, place.totalTWh)
  let takeaway = null
  if (t) {
    const yrs = t.last.year - t.first.year
    const cagr = yrs > 0 ? (Math.pow(t.last.value / t.first.value, 1 / yrs) - 1) * 100 : null
    takeaway = `${possessive(place.name)} electricity generation ${t.last.value >= t.first.value ? 'grew' : 'shrank'} from ${fmt(t.first.value)} to ${fmt(t.last.value)} TWh between ${t.first.year} and ${t.last.year}` + (isNum(cagr) ? `, about ${cagr.toFixed(1)}% a year.` : '.')
  }
  return (
    <Panel title='Electricity generation and demand' takeaway={takeaway}>
      {!hasData(place.totalTWh) ? <Empty /> : (
        <div className='h-[280px]' role='img' aria-label='Line chart of total generation and demand in terawatt-hours'>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
              {GRID}
              <XAxis dataKey='year' {...AX} minTickGap={24} />
              <YAxis {...AX} tickFormatter={fmtBig} />
              <Tooltip content={<ChartTip unit=' TWh' />} />
              <Legend wrapperStyle={legendStyle} />
              <Line dataKey='gen' name='Generation' stroke='#f4f4e4' strokeWidth={2.5} dot={false} connectNulls isAnimationActive={false} />
              {hasData(place.demandTWh) && <Line dataKey='demand' name='Demand' stroke='#e39b2b' strokeWidth={2} strokeDasharray='5 4' dot={false} connectNulls isAnimationActive={false} />}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  )
}

// ---------- scatter ----------
const stats = (pts) => {
  const xs = pts.map((p) => Math.log10(p.x)), ys = pts.map((p) => Math.log10(p.y))
  const n = xs.length
  if (n < 5) return null
  const mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n
  let sxy = 0, sxx = 0, syy = 0
  xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; syy += (ys[i] - my) ** 2 })
  if (!sxx || !syy) return null
  return { r: sxy / Math.sqrt(sxx * syy), slope: sxy / sxx, n }
}

export const ProsperityScatter = ({ summary, slug, name, compareSlug }) => {
  const all = useMemo(() => (summary?.scatter || [])
    .filter((p) => isNum(p.gdpPerCapita) && isNum(p.electricityPerCapitaKWh) && p.gdpPerCapita > 0 && p.electricityPerCapitaKWh > 0)
    .map((p) => ({ ...p, x: p.electricityPerCapitaKWh, y: p.gdpPerCapita, z: isNum(p.population) ? p.population : 1e6 })), [summary])
  const st = useMemo(() => stats(all), [all])
  const sel = all.find((p) => p.slug === slug)
  const cmp = compareSlug ? all.find((p) => p.slug === compareSlug) : null
  const others = all.filter((p) => p.slug !== slug && p.slug !== compareSlug)

  let takeaway = null
  if (st) {
    const mult = Math.pow(10, st.slope)
    takeaway = `Across ${st.n} countries, using 10x more electricity per person goes with about ${mult.toFixed(1)}x higher GDP per person (correlation ${st.r.toFixed(2)} on log scales).`
    if (sel) takeaway += ` ${name} sits at ${fmt(sel.x)} kWh and $${fmt(sel.y)} per person in ${sel.year}.`
    else if (slug !== 'world') takeaway += ` ${name} has no GDP data to plot.`
  }
  const Tip = ({ active, payload }) => {
    const p = active && payload?.[0]?.payload
    if (!p) return null
    return (
      <div className='bg-[#0e0d0d] border border-[--secondary-text]/50 rounded-[5px] px-3 py-2 text-[12px] font-a1 text-[--primary-text]'>
        <div className='mb-1'>{p.name} ({p.year})</div>
        <div><span className='text-[--secondary-text]'>Electricity</span> {fmt(p.x)} kWh/person</div>
        <div><span className='text-[--secondary-text]'>GDP</span> ${fmt(p.y)}/person</div>
        <div><span className='text-[--secondary-text]'>Population</span> {fmtBig(p.population)}</div>
      </div>
    )
  }
  const tickFmt = (v) => (v >= 1000 ? `${v / 1000}k` : v)
  const hl = (p, color, label) => p && (
    <Scatter name={label} data={[p]} fill={color} stroke='#fff' strokeWidth={2} isAnimationActive={false} />
  )
  return (
    <Panel title='Energy abundance vs prosperity' takeaway={takeaway}
      footnote='Each dot is a country in its most recent year with data. Both axes are logarithmic; dot size is population.'>
      {!all.length ? <Empty>Scatter data unavailable.</Empty> : (
        <div className='h-[360px] sm:h-[420px]' role='img' aria-label='Scatter plot of GDP per capita against electricity per capita on log axes'>
          <ResponsiveContainer>
            <ScatterChart margin={{ top: 10, right: 16, left: 0, bottom: 14 }}>
              {GRID}
              <XAxis type='number' dataKey='x' scale='log' domain={['auto', 'auto']} {...AX} tickFormatter={tickFmt} name='Electricity per person' label={{ value: 'Electricity per person (kWh, log)', position: 'insideBottom', offset: -8, fill: '#837e77', fontSize: 11 }} />
              <YAxis type='number' dataKey='y' scale='log' domain={['auto', 'auto']} {...AX} tickFormatter={(v) => `$${tickFmt(v)}`} name='GDP per person' />
              <ZAxis type='number' dataKey='z' range={[30, 400]} />
              <Tooltip content={<Tip />} cursor={{ strokeDasharray: '3 3', stroke: '#837e77' }} />
              <Scatter name='Countries' data={others} fill='#3d7ea6' fillOpacity={0.55} isAnimationActive={false} />
              {hl(cmp, COLORS.b, cmp?.name)}
              {hl(sel, '#7fd6a0', sel?.name)}
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  )
}

// ---------- compare ----------
export const CompareChart = ({ a, b }) => {
  const years = useMemo(() => [...new Set([...(a.years || []), ...(b.years || [])])].sort((x, y) => x - y), [a, b])
  const data = years.map((y) => {
    const ia = a.years.indexOf(y), ib = b.years.indexOf(y)
    return { year: y, a: ia >= 0 ? a.cleanShare?.[ia] ?? null : null, b: ib >= 0 ? b.cleanShare?.[ib] ?? null : null,
      aw: ia >= 0 ? a.windSolarShare?.[ia] ?? null : null, bw: ib >= 0 ? b.windSolarShare?.[ib] ?? null : null }
  })
  const sa = span(a.years, a.cleanShare), sb = span(b.years, b.cleanShare)
  let takeaway = null
  if (sa && sb) takeaway = `${a.name} moved from ${pct(sa.first.value)} to ${pct(sa.last.value)} clean electricity (${sa.first.year}-${sa.last.year}); ${b.name} moved from ${pct(sb.first.value)} to ${pct(sb.last.value)} (${sb.first.year}-${sb.last.year}).`
  return (
    <Panel title={`Clean share: ${a.name} vs ${b.name}`} takeaway={takeaway}>
      {!hasData(a.cleanShare) && !hasData(b.cleanShare) ? <Empty /> : (
        <div className='h-[320px]' role='img' aria-label={`Line chart comparing clean electricity share of ${a.name} and ${b.name}`}>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              {GRID}
              <XAxis dataKey='year' {...AX} minTickGap={24} />
              <YAxis {...AX} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
              <Tooltip content={<ChartTip unit='%' />} />
              <Legend wrapperStyle={legendStyle} />
              <Line dataKey='a' name={`${a.name} clean`} stroke={COLORS.a} strokeWidth={2.5} dot={false} connectNulls isAnimationActive={false} />
              <Line dataKey='b' name={`${b.name} clean`} stroke={COLORS.b} strokeWidth={2.5} dot={false} connectNulls isAnimationActive={false} />
              <Line dataKey='aw' name={`${a.name} wind+solar`} stroke={COLORS.a} strokeDasharray='4 4' strokeWidth={1.5} dot={false} connectNulls isAnimationActive={false} />
              <Line dataKey='bw' name={`${b.name} wind+solar`} stroke={COLORS.b} strokeDasharray='4 4' strokeWidth={1.5} dot={false} connectNulls isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  )
}
