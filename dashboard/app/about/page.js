"use client"
import React from 'react'
import Link from 'next/link'
import { Github } from 'lucide-react'
import { InViewFade } from '@/components/fade'
import { TextRevealWipe } from '@/components/swipe'
import { Narrative, A, Section, ExtLink } from '@/components/site'
import { useIndex } from '@/lib/data'

const rules = [
  <>Only <A>electricity generation in TWh</A> is used; capacity (GW), prices and emissions factors are out of scope.</>,
  <>Only <A>complete calendar years through 2025</A> are kept, so partial-year months never skew a trend.</>,
  <>Ember&apos;s monthly rows are summed to yearly totals per country and fuel; <A>aggregate regions</A> are excluded, with World reported separately.</>,
  <>Fuels are grouped into <A>Coal, Gas, Nuclear, Hydro, Wind, Solar, Bioenergy and Other</A>. Clean = nuclear + hydro + wind + solar + bioenergy.</>,
  <>Shares are percentages of total generation. A missing value stays <A>missing (null)</A> instead of being filled with zero, and charts skip it.</>,
  <>Population, GDP and per-person figures come from <A>Our World in Data</A> and are matched to countries by name; countries without a match are left off the prosperity scatter.</>,
  <>The People tab uses <A>OWID population</A> and per-person series (1990-2025); people are grouped by their country&apos;s latest clean-electricity share, covering only the countries in this dataset, and gaps stay <A>null</A>.</>,
]

export default function About() {
  const { data: index } = useIndex()
  return (
    <div className='main'>
      <div className='frame'>
        <div className='frame-content pt-14'>
          <TextRevealWipe className='title'>About</TextRevealWipe>
          <Narrative body={<>Everything on this site is <A>static</A>: a Python pipeline cleans the raw data and writes JSON files that the dashboard reads directly in your browser.</>}>
            Frontier Facts is a <A>positive</A>, <A>unified</A> and <A>factual</A> look at humanity&apos;s frontier technologies.
          </Narrative>

          <Section title='Methodology'>
            <ol className='space-y-3 list-decimal pl-5'>
              {rules.map((r, i) => <li key={i}>{r}</li>)}
            </ol>
          </Section>
          <Section title='Sources'>
            <ul className='space-y-2 list-disc pl-5'>
              <li><ExtLink href='https://ember-energy.org/data/monthly-electricity-data/'>Ember Monthly Electricity Data</ExtLink>: generation by fuel (credit: Ember, CC BY 4.0).</li>
              <li><ExtLink href='https://github.com/owid/energy-data'>Our World in Data Energy Dataset</ExtLink>: population, GDP and energy per person.</li>
            </ul>
            {index && <p className='mt-3 text-[13px] text-[--secondary-text]'>Data generated {new Date(index.generatedAt).toUTCString()} · years {index.yearRange?.[0]}-{index.yearRange?.[1]}.</p>}
          </Section>
          <Section title='Team'>
            <p><A>Veer Saraf</A> and <A>Lipi Makwana</A>, CS 122-04, Fall 2026.</p>
            <p className='mt-3'><ExtLink href='https://github.com/CS122-04-FA26/frontier-facts'>github.com/CS122-04-FA26/frontier-facts</ExtLink></p>
          </Section>
          <div className='h-10' />
        </div>
        <div className='frame-bar'>
          <div className='md:absolute bottom-0 flex md:block w-full'>
            <InViewFade initialDelay={400} className='flex-1 py-3'>
              <a className='tag hover:text-[--primary-text] gap-1' href='https://github.com/CS122-04-FA26/frontier-facts' target='_blank' rel='noopener noreferrer' aria-label='GitHub repository'><Github size={11} /> GitHub</a>
            </InViewFade>
            <Link className='frame-button' href='/dashboard'>Dashboard</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
