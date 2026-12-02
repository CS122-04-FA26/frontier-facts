"use client"
import React from 'react'
import Link from 'next/link'
import { Github } from 'lucide-react'
import { InViewFade } from '@/components/fade'
import { TextRevealWipe } from '@/components/swipe'
import { Card } from '@/components/card'
import { Counter } from '@/components/counter'
import { Narrative, A, Section, ExtLink } from '@/components/site'
import { useIndex } from '@/lib/data'
import useSWR from 'swr'
import { fetcher, isNum } from '@/lib/data'
import img from "@/assests/images/c.png"

const Stat = ({ label, children, sub }) => (
  <div className='chart px-4 py-4 !overflow-hidden'>
    <div className='text-[11px] uppercase text-[--secondary-text] font-a1'>{label}</div>
    <div className='text-[32px] md:text-[38px] text-[--primary-text] font-a1 leading-tight'>{children}</div>
    <div className='text-[12px] text-[#aaaaaa] font-a1'>{sub}</div>
  </div>
)

export default function Home() {
  const { data: world } = useSWR('/data/world.json', fetcher)
  const { data: index } = useIndex()
  const h = world?.headline
  const { data: summary } = useSWR('/data/summary.json', fetcher)
  const pw = summary?.people?.world

  return (
    <div className='main'>
      <div className='frame'>
        <div className='frame-content pt-14'>
          <Card img={img} />
          <InViewFade initialDelay={400}>
            <TextRevealWipe className='title'>Frontier Facts</TextRevealWipe>
            <div className='description'>A positive, unified, and factual way to look at humanity&apos;s frontier technologies</div>
          </InViewFade>

          <Narrative body={<>We start with <A>electricity</A>, the technology everything else runs on, and follow the data on <A>solar</A>, <A>wind</A>, <A>nuclear</A> and the rest of the mix, country by country.</>}>
            Is the world moving toward <A>abundance</A>?
          </Narrative>

          <div className='grid sm:grid-cols-2 lg:grid-cols-4 gap-3 my-8' aria-live='polite'>
            <Stat label={h ? `World generation since ${h.firstYear}` : 'World generation'} sub={h ? `${Math.round(h.totalTWhFirst).toLocaleString()} to ${Math.round(h.totalTWhLatest).toLocaleString()} TWh` : 'Loading...'}>
              {h && isNum(h.growthMultiple) ? <Counter value={(h.growthMultiple - 1) * 100} suffix='%' prefix={h.growthMultiple >= 1 ? '+' : ''} /> : 'n/a'}
            </Stat>
            <Stat label='Clean share of electricity' sub={h ? `${h.cleanShareFirst?.toFixed(1)}% in ${h.firstYear} to ${h.cleanShareLatest?.toFixed(1)}% in ${h.lastYear}` : 'Loading...'}>
              {h ? <Counter value={h.cleanShareLatest} decimals={1} suffix='%' /> : 'n/a'}
            </Stat>
            <Stat label='Wind + solar share' sub={h ? `${h.windSolarShareFirst?.toFixed(1)}% in ${h.firstYear} to ${h.windSolarShareLatest?.toFixed(1)}% in ${h.lastYear}` : 'Loading...'}>
              {h ? <Counter value={h.windSolarShareLatest} decimals={1} suffix='%' /> : 'n/a'}
            </Stat>
            <Stat label='Electricity per person' sub={pw ? `kWh a year, ${pw.firstYear} to ${pw.lastYear}: ${Math.round(pw.electricityPerCapitaKWhFirst).toLocaleString()} to ${Math.round(pw.electricityPerCapitaKWhLast).toLocaleString()}` : 'Loading...'}>
              {pw && isNum(pw.electricityPerCapitaKWhLast) ? <Counter value={pw.electricityPerCapitaKWhLast} suffix=' kWh' /> : 'n/a'}
            </Stat>
          </div>

          <InViewFade className='my-8'>
            <Link href='/dashboard' className='inline-block bg-[--primary-text] text-black uppercase font-a1 px-8 py-4 text-[18px] hover:opacity-90'>Explore the dashboard</Link>
          </InViewFade>

          <Section title='About'>
            <p>Frontier Facts is a CS 122-04 (Fall 2026) project by <A>Veer Saraf</A> and <A>Lipi Makwana</A>. It turns open electricity data into an interactive look at how {index ? `${index.countries.length} countries` : 'countries'} and the world generate power, and whether that power is getting cleaner and more plentiful.</p>
          </Section>
          <Section title='Data sources'>
            <p><ExtLink href='https://ember-energy.org/data/monthly-electricity-data/'>Ember Monthly Electricity Data</ExtLink> supplies electricity generation by fuel (credit: Ember). <ExtLink href='https://github.com/owid/energy-data'>Our World in Data</ExtLink> supplies population, GDP and per-person energy figures. Details are on the <Link href='/about' className='underline underline-offset-4 text-[--primary-text]'>About page</Link>.</p>
          </Section>
          <div className='h-10' />
        </div>

        <div className='frame-bar'>
          <div className='md:absolute bottom-0 flex md:block w-full'>
            <InViewFade initialDelay={600} className='flex-1 py-3'>
              <h1 className='tag justify-between flex-1'>CS 122-04 <span>FA26</span></h1>
              <div className='tag justify-between flex-1 my-3'>BY <span className='flex gap-1 items-center'>Veer Saraf, Lipi Makwana</span></div>
              <a className='tag hover:text-[--primary-text] gap-1' href='https://github.com/CS122-04-FA26/frontier-facts' target='_blank' rel='noopener noreferrer' aria-label='GitHub repository'><Github size={11} /> GitHub</a>
            </InViewFade>
            <Link className='frame-button' href='/dashboard'>Dashboard</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
