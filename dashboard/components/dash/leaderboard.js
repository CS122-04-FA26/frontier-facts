"use client"
import React from 'react'
import { Panel } from './panel'
import { fmt, isNum } from '@/lib/data'

const BOARDS = [
  { key: 'cleanShare', title: 'Cleanest grids', unit: '%', digits: 1, note: (r) => `${r.name} runs on ${fmt(r.value, 1)}% clean electricity.` },
  { key: 'windSolarShare', title: 'Wind + solar leaders', unit: '%', digits: 1, note: (r) => `${r.name} gets ${fmt(r.value, 1)}% of its power from wind and solar.` },
  { key: 'nuclearShare', title: 'Nuclear leaders', unit: '%', digits: 1, note: (r) => `${r.name} generates ${fmt(r.value, 1)}% of its electricity from nuclear.` },
  { key: 'solarGrowth', title: 'Most solar added since 2019', unit: ' TWh', digits: 0, note: (r) => `${r.name} added ${fmt(r.value, 0)} TWh of yearly solar generation between 2019 and 2025.` },
]

const Board = ({ board, rows, onPick }) => {
  const list = (rows || []).filter((r) => isNum(r.value)).slice(0, 10)
  const max = Math.max(...list.map((r) => r.value), 1)
  return (
    <Panel title={board.title} takeaway={list[0] ? board.note(list[0]) : null}>
      {!list.length ? <div className='px-3 text-[--secondary-text] text-[14px]'>No data.</div> : (
        <ol className='px-3 space-y-1.5'>
          {list.map((r, i) => (
            <li key={r.slug}>
              <a href={`/dashboard?country=${r.slug}`} onClick={(e) => { e.preventDefault(); onPick(r.slug) }}
                className='group block' aria-label={`${r.name}, ${fmt(r.value, board.digits)}${board.unit}. Open dashboard for ${r.name}`}>
                <div className='flex items-center gap-2 text-[13px] font-a1'>
                  <span className='w-5 text-[--secondary-text] font-mono'>{i + 1}</span>
                  <span className='text-[--primary-text] group-hover:underline'>{r.name}</span>
                  <span className='ml-auto text-[--primary-text]'>{fmt(r.value, board.digits)}{board.unit}</span>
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

export const Leaderboards = ({ summary, onPick }) => (
  <div className='grid md:grid-cols-2 gap-5'>
    {BOARDS.map((b) => <Board key={b.key} board={b} rows={summary?.leaders?.[b.key]} onPick={onPick} />)}
  </div>
)
