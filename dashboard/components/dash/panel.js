"use client"
import React from 'react'
import { InViewFade } from '@/components/fade'

export const Panel = ({ title, takeaway, controls, children, className = '', footnote }) => (
  <InViewFade initialDelay={100} className={className}>
    <section className='chart pt-4 pb-3' aria-label={title}>
      <div className='flex flex-wrap items-start justify-between gap-2 px-3'>
        <h2 className='chart-title !mx-0'>{title}</h2>
        {controls}
      </div>
      {takeaway && <p className='chart-desc !w-full lg:!w-[80%] !text-[#cfcfc0] mt-2 sm:mt-2'>{takeaway}</p>}
      <div className='mt-3 px-1'>{children}</div>
      {footnote && <p className='px-3 mt-2 text-[11px] text-[--secondary-text]'>{footnote}</p>}
    </section>
  </InViewFade>
)

export const Toggle = ({ options, value, onChange, label }) => (
  <div role='group' aria-label={label} className='flex border border-[--secondary-text]/50 rounded-[5px] overflow-hidden'>
    {options.map((o) => (
      <button key={o.value} type='button' aria-pressed={value === o.value} onClick={() => onChange(o.value)}
        className={`px-3 py-1 text-[11px] uppercase font-a1 ${value === o.value ? 'bg-[--primary-text] text-black' : 'text-[--secondary-text] hover:text-[--primary-text]'}`}>
        {o.label}
      </button>
    ))}
  </div>
)

export const Empty = ({ children = 'Not enough data to chart this for the selected country.' }) => (
  <div className='h-[200px] flex items-center justify-center text-[--secondary-text] text-[14px] px-6 text-center'>{children}</div>
)

export const ChartTip = ({ active, payload, label, unit = '', digits = 1, labelFmt }) => {
  if (!active || !payload?.length) return null
  const rows = payload.filter((p) => p.value !== null && p.value !== undefined)
  return (
    <div className='bg-[#0e0d0d] border border-[--secondary-text]/50 rounded-[5px] px-3 py-2 text-[12px] font-a1 text-[--primary-text]'>
      <div className='mb-1'>{labelFmt ? labelFmt(label) : label}</div>
      {rows.map((p) => (
        <div key={p.dataKey ?? p.name} className='flex items-center gap-2'>
          <span className='w-2 h-2 inline-block' style={{ background: p.color || p.stroke || p.fill }} />
          <span className='text-[--secondary-text]'>{p.name}</span>
          <span className='ml-auto pl-3'>{typeof p.value === 'number' ? p.value.toLocaleString('en-US', { maximumFractionDigits: digits }) : p.value}{unit}</span>
        </div>
      ))}
    </div>
  )
}
