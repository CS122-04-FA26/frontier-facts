"use client"
import React, { useEffect, useMemo, useState } from 'react'
import { Combobox } from '@/components/ui/combobox'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { TextRevealWipe } from '@/components/swipe'
import { InViewFade } from '@/components/fade'
import { Counter } from '@/components/counter'
import { MixChart, ShareLines, DemandChart, ProsperityScatter, CompareChart } from '@/components/dash/charts'
import { Leaderboards } from '@/components/dash/leaderboard'
import { PeopleTiles, ElectricityPerPerson, PopulationVsEnergy, CleanBrackets, TopPerPerson } from '@/components/dash/people'
import { useIndex, usePlace, useSummary, span, fmt, isNum, possessive } from '@/lib/data'

const TABS = ['overview', 'trends', 'prosperity', 'compare', 'leaderboards', 'people']

const Tile = ({ label, value, decimals = 0, suffix = '', sub }) => (
  <div className='chart px-4 py-4 !overflow-hidden' role='group' aria-label={label}>
    <div className='text-[11px] uppercase text-[--secondary-text] font-a1'>{label}</div>
    <Counter value={value} decimals={decimals} suffix={suffix} className='text-[34px] md:text-[40px] font-a1 text-[--primary-text] leading-tight' />
    <div className='text-[12px] text-[#aaaaaa] font-a1 min-h-[18px]'>{sub}</div>
  </div>
)

const Tiles = ({ place }) => {
  const h = place.headline || {}
  const t = span(place.years, place.totalTWh)
  const mult = t ? t.last.value / t.first.value : h.growthMultiple
  const range = (a, b, y1, y2) => isNum(a) && isNum(b) ? `from ${fmt(a, 1)}% in ${y1}` : ''
  return (
    <div className='grid grid-cols-2 lg:grid-cols-4 gap-3'>
      <Tile label={`Generation ${h.lastYear ?? ''}`} value={h.totalTWhLatest} suffix=' TWh' sub={isNum(mult) ? `${mult.toFixed(2)}x since ${h.firstYear}` : ''} />
      <Tile label='Clean share' value={h.cleanShareLatest} decimals={1} suffix='%' sub={range(h.cleanShareFirst, h.cleanShareLatest, h.firstYear)} />
      <Tile label='Wind + solar' value={h.windSolarShareLatest} decimals={1} suffix='%' sub={range(h.windSolarShareFirst, h.windSolarShareLatest, h.firstYear)} />
      <Tile label='Coal share' value={h.coalShareLatest} decimals={1} suffix='%' sub={range(h.coalShareFirst, h.coalShareLatest, h.firstYear)} />
    </div>
  )
}

const Acc = ({ children, body }) => (
  <Accordion className='my-8' type='single' collapsible>
  <AccordionItem value='item-1'>
      <AccordionTrigger icon={!!body}>{children}</AccordionTrigger>
      {body && <AccordionContent>{body}</AccordionContent>}
    </AccordionItem>
  </Accordion>
)
const A = ({ children }) => <span className='acc-span'>{children}</span>


export default function Dashboard() {
  const { data: index, error: indexError } = useIndex()
  const { data: summary } = useSummary()
  const [tab, setTab] = useState('overview')
  const [country, setCountry] = useState('world')
  const [compare, setCompare] = useState('united-states')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    if (p.get('country')) setCountry(p.get('country'))
    if (p.get('compare')) setCompare(p.get('compare'))
    if (TABS.includes(p.get('tab'))) setTab(p.get('tab'))
    setReady(true)
  }, [])
  useEffect(() => {
    if (!ready) return
    const p = new URLSearchParams()
    if (country !== 'world') p.set('country', country)
    if (tab === 'compare') p.set('compare', compare)
    if (tab !== 'overview') p.set('tab', tab)
    const qs = p.toString()
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname)
  }, [country, compare, tab, ready])

  const options = useMemo(() => [{ label: 'World', value: 'world' }, ...(index?.countries || []).map((c) => ({ label: c.name, value: c.slug })).sort((a, b) => a.label.localeCompare(b.label))], [index])
  const known = options.some((o) => o.value === country)
  const slug = index && !known ? 'world' : country
  const { data: place, error: placeError } = usePlace(slug)
  const cmpSlug = compare === slug ? (slug === 'world' ? 'united-states' : 'world') : compare
  const { data: other } = usePlace(tab === 'compare' ? cmpSlug : null)
  const { data: world } = usePlace('world')
  const pick = (s) => { setCountry(s); setTab('overview') }

  if (indexError || placeError) return <div className='loading-page'>Could not load data</div>
  if (!index || !place) return <div className='loading-page' role='status'>Loading data...</div>

  const h = place.headline || {}
  const name = place.name
  const next = () => setTab(TABS[(TABS.indexOf(tab) + 1) % TABS.length])
  return (
    <div className='main'>
      <Tabs value={tab} onValueChange={setTab} className='frame'>
        <TabsContent value='overview' className='frame-content pt-14'>
          <TextRevealWipe className='title'>{name}</TextRevealWipe>
          <div className='description mb-6'>Electricity generation {h.firstYear}-{h.lastYear}: how much, from what, and how fast it is changing.</div>
          <InViewFade initialDelay={200}><Tiles place={place} /></InViewFade>
          <Acc body={<>Every fuel is measured in <A>terawatt-hours</A> of generation, so the chart below is a fair <A>like-for-like</A> picture of the mix. Switch to <A>% of mix</A> to see how the shares shift.</>}>
            {isNum(h.cleanShareLatest) ? <><A>{possessive(name)} electricity</A> is now <A>{fmt(h.cleanShareLatest, 0)}% clean</A>, with <A>wind and solar</A> supplying <A>{fmt(h.windSolarShareLatest, 0)}%</A> of the total.</> : <>Explore how <A>{possessive(name)}</A> electricity mix has changed.</>}
          </Acc>
          <div className='mb-10'><MixChart place={place} /></div>
        </TabsContent>

        <TabsContent value='trends' className='frame-content pt-14'>
          <Acc>Across the world, <A>clean power</A> is <A>steadily rising</A> while <A>fossil share</A> is <A>flat or falling</A>. See what that looks like for <A>{name}</A>.</Acc>
          <div className='space-y-5 mb-10'>
            <ShareLines place={place} />
            <DemandChart place={place} />
          </div>
        </TabsContent>

        <TabsContent value='prosperity' className='frame-content pt-14'>
          <Acc body={<>Countries with <A>more electricity per person</A> tend to be <A>richer</A>. The relationship is not proof of cause, but <A>almost no high-income country</A> is short on power.</>}>There are <A>no energy-poor rich countries</A>: <A>abundant electricity</A> and <A>prosperity</A> rise together.</Acc>
          <div className='mb-10'><ProsperityScatter summary={summary} slug={slug} name={name}  /></div>
        </TabsContent>

        <TabsContent value='compare' className='frame-content pt-14'>
          <Acc>Put <A>{name}</A> next to another country to see who is <A>decarbonising faster</A>. Pick the second country in the sidebar.</Acc>
          <div className='mb-10'>{other ? <CompareChart a={place} b={other} /> : <div className='loading-page' role='status'>Loading...</div>}</div>
        </TabsContent>

        <TabsContent value='leaderboards' className='frame-content pt-14'>
          <Acc>Pick any country from the <A>leaderboards</A> to open its dashboard. Ranks use each country&apos;s <A>latest complete year</A>.</Acc>
          <div className='mb-10'><Leaderboards summary={summary} onPick={pick} /></div>
        </TabsContent>

        <TabsContent value='people' className='frame-content pt-14'>
          <TextRevealWipe className='title'>{name}</TextRevealWipe>
          <Acc body={<>Abundant electricity only matters if it reaches <A>people</A>. These charts divide the power supply by <A>headcount</A> and show how many people live on <A>clean grids</A>.</>}>
            How does <A>energy abundance</A> reach <A>people</A>? Look at <A>{possessive(name)}</A> electricity <A>per person</A>.
          </Acc>
          <div className='space-y-5 mb-10'>
            <InViewFade initialDelay={200}><PeopleTiles place={place} /></InViewFade>
            <ElectricityPerPerson place={place} world={world} />
            <PopulationVsEnergy place={place} />
            <CleanBrackets summary={summary} />
            <TopPerPerson summary={summary} onPick={(s) => { setCountry(s); setTab('people') }} />
          </div>
        </TabsContent>

        <TabsList>
          <InViewFade initialDelay={300} className='flex-1 overflow-auto h-[80px] md:h-[calc(100%-118px)]'>
            <h1 className='tag mt-2' onClick={() => setTab('overview')}><div className='tag-box' />DASHBOARD</h1>
            <TabsTrigger value='overview' className='mt-5'><div className='font-mono'>01</div> Overview</TabsTrigger>
            <TabsTrigger value='trends'><div className='font-mono'>02</div> Trends</TabsTrigger>
            <TabsTrigger value='prosperity'><div className='font-mono'>03</div> Prosperity</TabsTrigger>
            <TabsTrigger value='compare'><div className='font-mono'>04</div> Compare</TabsTrigger>
            <TabsTrigger value='leaderboards'><div className='font-mono'>05</div> Leaderboards</TabsTrigger>
            <TabsTrigger value='people'><div className='font-mono'>06</div> People</TabsTrigger>
          </InViewFade>
          {tab === 'compare' && <Combobox options={options.filter((o) => o.value !== slug)} value={cmpSlug} setValue={setCompare} label='Compare with' />}
          <Combobox options={options} value={slug} setValue={setCountry} label='Country' />
          <button type='button' className='frame-button' onClick={next} aria-label='Next section'>Next</button>
        </TabsList>
      </Tabs>
    </div>
  )
}
