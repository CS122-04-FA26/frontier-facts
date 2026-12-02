"use client"
import React, { useMemo, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, Cell, Line, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Panel, Toggle, Empty, ChartTip } from './panel'
import { Counter } from '@/components/counter'
import { COLORS, isNum, span, fmt, fmtBig, possessive, poss } from '@/lib/data'

const AX = { tickLine: false, axisLine: false, tick: { fill: '#837e77', fontSize: 11 } }
const GRID = <CartesianGrid vertical={false} stroke='#ffffff' strokeOpacity={0.08} />
const legendStyle = { fontSize: 12, color: '#cfcfc0' }
const hasData = (arr) => (arr || []).some(isNum)
const lastVal = (years, arr) => { for (let i = (arr || []).length - 1; i >= 0; i--) if (isNum(arr[i])) return { year: years[i], value: arr[i] }; return null }

const Tile = ({ label, value, decimals = 0, suffix = '', sub }) => (
  <div className='chart px-4 py-4 !overflow-hidden' role='group' aria-label={label}>
    <div className='text-[11px] uppercase text-[--secondary-text] font-a1'>{label}</div>
    <Counter value={value} decimals={decimals} suffix={suffix} className='text-[30px] md:text-[36px] font-a1 text-[--primary-text] leading-tight' />
    <div className='text-[12px] text-[#aaaaaa] font-a1 min-h-[18px]'>{sub}</div>
  </div>
)

export const PeopleTiles = ({ place }) => {
  const p = place.people || {}
  const y = p.years || []
  const pop = lastVal(y, p.population)
  const el = lastVal(y, p.electricityPerCapitaKWh)
  const elSpan = span(y, p.electricityPerCapitaKWh)
  const pe = lastVal(y, p.primaryEnergyPerCapitaKWh)
  const gdp = lastVal(y, p.gdpPerCapita)
  const popM = pop ? pop.value / 1e6 : null
  const popBig = pop && pop.value >= 1e9
  return (
    <div className='grid grid-cols-2 lg:grid-cols-4 gap-3'>
      <Tile label={`Population ${pop?.year ?? ''}`} value={pop ? (popBig ? pop.value / 1e9 : popM) : null} decimals={popBig ? 2 : popM >= 10 ? 0 : 1} suffix={popBig ? ' billion' : ' million'} sub='people' />
      <Tile label={`Electricity / person ${el?.year ?? ''}`} value={el?.value} suffix=' kWh'
        sub={elSpan ? `${elSpan.last.value >= elSpan.first.value ? '+' : ''}${fmt((elSpan.last.value / elSpan.first.value - 1) * 100, 0)}% since ${elSpan.first.year}` : ''} />
      <Tile label={`Primary energy / person ${pe?.year ?? ''}`} value={pe?.value} suffix=' kWh' sub='all fuels, incl. heat and transport' />
      <Tile label={`GDP / person ${gdp?.year ?? ''}`} value={gdp?.value} prefix='$' sub='international dollars' />
    </div>
  )
}

const merge = (place, world, key, showWorld) => {
  const y = place.people?.years || []
  return y.map((yr, i) => ({ year: yr, a: place.people?.[key]?.[i] ?? null, w: showWorld ? world?.people?.[key]?.[i] ?? null : null }))
}

export const ElectricityPerPerson = ({ place, world }) => {
  const isWorld = place.name === 'World'
  const data = useMemo(() => merge(place, world, 'electricityPerCapitaKWh', !isWorld), [place, world, isWorld])
  const s = span(place.people?.years, place.people?.electricityPerCapitaKWh)
  const w = lastVal(world?.people?.years, world?.people?.electricityPerCapitaKWh)
  let takeaway = null
  if (s) {
    takeaway = `The average person in ${poss(place.name)} uses ${fmt(s.last.value)} kWh of electricity a year, ${s.last.value >= s.first.value ? 'up' : 'down'} from ${fmt(s.first.value)} in ${s.first.year}.`
    if (!isWorld && w) takeaway += ` The world average is ${fmt(w.value)} kWh.`
  }
  return (
    <Panel title='Electricity per person' takeaway={takeaway} footnote='Kilowatt-hours of electricity per person per year.'>
      {!hasData(place.people?.electricityPerCapitaKWh) ? <Empty /> : (
        <div className='h-[300px]' role='img' aria-label={`Line chart of electricity per person in ${place.name}`}>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
              {GRID}
              <XAxis dataKey='year' {...AX} minTickGap={24} />
              <YAxis {...AX} tickFormatter={fmtBig} />
              <Tooltip content={<ChartTip unit=' kWh' digits={0} />} />
              <Legend wrapperStyle={legendStyle} />
              <Line dataKey='a' name={place.name} stroke={COLORS.a} strokeWidth={2.5} dot={false} connectNulls isAnimationActive={false} />
              {!isWorld && hasData(world?.people?.electricityPerCapitaKWh) && <Line dataKey='w' name='World' stroke={COLORS.b} strokeWidth={1.5} strokeDasharray='5 4' dot={false} connectNulls isAnimationActive={false} />}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  )
}

export const PopulationVsEnergy = ({ place }) => {
  const [mode, setMode] = useState('pop')
  const p = place.people || {}
  const y = p.years || []
  const popS = span(y, p.population)
  const elS = span(y, p.electricityPerCapitaKWh)
  const base = (arr, from) => { const i = y.indexOf(from); const v = arr?.[i]; return isNum(v) && v > 0 ? v : null }
  const idxYear = popS && elS ? Math.max(popS.first.year, elS.first.year) : null
  const data = useMemo(() => y.map((yr, i) => {
    const pb = idxYear ? base(p.population, idxYear) : null
    const eb = idxYear ? base(p.electricityPerCapitaKWh, idxYear) : null
    const pv = p.population?.[i], ev = p.electricityPerCapitaKWh?.[i]
    return {
      year: yr, pop: isNum(pv) ? pv / 1e6 : null,
      popIdx: pb && isNum(pv) && yr >= idxYear ? (pv / pb) * 100 : null,
      // total electricity = per person x headcount, indexed to the same base year
      totIdx: pb && eb && isNum(pv) && isNum(ev) && yr >= idxYear ? ((ev * pv) / (eb * pb)) * 100 : null,
      perIdx: eb && isNum(ev) && yr >= idxYear ? (ev / eb) * 100 : null,
    }
  }), [place, idxYear])
  let takeaway = null
  if (mode === 'pop' && popS) {
    const g = (popS.last.value / popS.first.value - 1) * 100
    takeaway = `${possessive(place.name)} population ${g >= 0 ? 'grew' : 'shrank'} from ${fmtBig(popS.first.value)} in ${popS.first.year} to ${fmtBig(popS.last.value)} in ${popS.last.year} (${g >= 0 ? '+' : ''}${fmt(g, 0)}%).`
  } else if (mode === 'idx' && idxYear) {
    const last = [...data].reverse().find((d) => isNum(d.popIdx) && isNum(d.perIdx))
    if (last) takeaway = `Since ${idxYear}, population in ${poss(place.name)} is at ${fmt(last.popIdx, 0)} while electricity per person is at ${fmt(last.perIdx, 0)} (${idxYear} = 100)${last.perIdx > last.popIdx ? ': energy per person has grown faster than headcount.' : '.'}`
  }
  const ok = mode === 'pop' ? hasData(p.population) : !!idxYear
  return (
    <Panel title={mode === 'pop' ? 'Population over time' : 'Energy growth vs population growth'} takeaway={takeaway}
      controls={<Toggle label='Chart view' value={mode} onChange={setMode} options={[{ value: 'pop', label: 'Population' }, { value: 'idx', label: 'Indexed' }]} />}
      footnote={mode === 'idx' && idxYear ? `All lines indexed to ${idxYear} = 100. Total electricity = electricity per person x population.` : undefined}>
      {!ok ? <Empty /> : (
        <div className='h-[300px]' role='img' aria-label={`Chart of ${place.name} population and electricity growth`}>
          <ResponsiveContainer>
            {mode === 'pop' ? (
              <AreaChart data={data} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
                {GRID}
                <XAxis dataKey='year' {...AX} minTickGap={24} />
                <YAxis {...AX} tickFormatter={(v) => `${fmtBig(v * 1e6)}`} domain={[0, 'auto']} />
                <Tooltip content={<ChartTip unit=' million' digits={1} />} />
                <Area dataKey='pop' name='Population' stroke='#3d9fd6' fill='#3d9fd6' fillOpacity={0.35} strokeWidth={2} connectNulls isAnimationActive={false} />
              </AreaChart>
            ) : (
              <LineChart data={data.filter((d) => d.year >= idxYear)} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
                {GRID}
                <XAxis dataKey='year' {...AX} minTickGap={24} />
                <YAxis {...AX} domain={['auto', 'auto']} />
                <Tooltip content={<ChartTip digits={0} />} />
                <Legend wrapperStyle={legendStyle} />
                <Line dataKey='popIdx' name='Population' stroke='#3d9fd6' strokeWidth={2.5} dot={false} connectNulls isAnimationActive={false} />
                <Line dataKey='perIdx' name='Electricity per person' stroke={COLORS.clean} strokeWidth={2.5} dot={false} connectNulls isAnimationActive={false} />
                <Line dataKey='totIdx' name='Total electricity' stroke={COLORS.b} strokeWidth={2} strokeDasharray='5 4' dot={false} connectNulls isAnimationActive={false} />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  )
}

const bracketColor = (min) => ['#c4a15a', '#b6a860', '#a0b470', '#86c68a', '#7fd6a0'][Math.min(4, Math.floor(min / 20))]

export const CleanBrackets = ({ summary }) => {
  const pp = summary?.people
  const rows = (pp?.brackets || []).map((b) => ({ ...b, label: `${b.min}–${b.max}% clean` }))
  const top = rows.length ? rows.reduce((m, r) => (r.shareOfWorld > m.shareOfWorld ? r : m)) : null
  const high = rows.filter((r) => r.min >= 60).reduce((s, r) => s + (r.shareOfWorld || 0), 0)
  const takeaway = top ? `The largest group, ${fmt(top.shareOfWorld, 0)}% of the world's people, lives in countries whose electricity is ${top.min}–${top.max}% clean. Only ${fmt(high, 0)}% live where it is at least 60% clean.` : null
  return (
    <Panel title='How many people live at each clean-electricity level' takeaway={takeaway}
      footnote={pp ? `Share of world population (${fmtBig(pp.worldPopulation)} people, ${pp.year}), grouped by their country's clean share of electricity. Covers ${fmt(pp.coveragePct, 1)}% of the world's population (the countries in this dataset).` : undefined}>
      {!rows.length ? <Empty>Bracket data unavailable.</Empty> : (
        <div className='h-[280px]' role='img' aria-label='Bar chart of share of world population by clean electricity bracket'>
          <ResponsiveContainer>
            <BarChart data={rows} layout='vertical' margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
              <CartesianGrid horizontal={false} stroke='#ffffff' strokeOpacity={0.08} />
              <XAxis type='number' {...AX} tickFormatter={(v) => `${v}%`} />
              <YAxis type='category' dataKey='label' {...AX} width={96} />
              <Tooltip cursor={{ fill: '#ffffff', fillOpacity: 0.05 }} content={({ active, payload }) => {
                const r = active && payload?.[0]?.payload
                if (!r) return null
                return (
                  <div className='bg-[#0e0d0d] border border-[--secondary-text]/50 rounded-[5px] px-3 py-2 text-[12px] font-a1 text-[--primary-text]'>
                    <div className='mb-1'>{r.label}</div>
                    <div>{fmt(r.shareOfWorld, 1)}% of world population ({fmtBig(r.population)})</div>
                    <div className='text-[--secondary-text]'>{r.countries} countries</div>
                  </div>
                )
              }} />
              <Bar dataKey='shareOfWorld' name='Share of world' radius={[0, 3, 3, 0]} isAnimationActive={false}>
                {rows.map((r) => <Cell key={r.min} fill={bracketColor(r.min)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  )
}

export const TopPerPerson = ({ summary, onPick }) => {
  const list = (summary?.people?.topElectricityPerCapita || []).filter((r) => isNum(r.value)).slice(0, 10)
  const max = Math.max(...list.map((r) => r.value), 1)
  return (
    <Panel title='Top 10 countries by electricity per person' takeaway={list[0] ? `${list[0].name} leads with ${fmt(list[0].value)} kWh per person a year, ${list[1] ? `ahead of ${list[1].name} at ${fmt(list[1].value)}.` : '.'}` : null}>
      {!list.length ? <div className='px-3 text-[--secondary-text] text-[14px]'>No data.</div> : (
        <ol className='px-3 space-y-1.5'>
          {list.map((r, i) => (
            <li key={r.slug}>
              <a href={`/dashboard?country=${r.slug}&tab=people`} onClick={(e) => { e.preventDefault(); onPick(r.slug) }} className='group block'
                aria-label={`${r.name}, ${fmt(r.value)} kWh per person. Open dashboard for ${r.name}`}>
                <div className='flex items-center gap-2 text-[13px] font-a1'>
                  <span className='w-5 text-[--secondary-text] font-mono'>{i + 1}</span>
                  <span className='text-[--primary-text] group-hover:underline'>{r.name}</span>
                  <span className='ml-auto text-[--primary-text]'>{fmt(r.value)} kWh</span>
                </div>
                <div className='ml-7 h-1.5 bg-white/10 rounded-full overflow-hidden'>
                  <div className='h-full bg-[#7fd6a0] rounded-full transition-all duration-700' style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
                </div>
              </a>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
