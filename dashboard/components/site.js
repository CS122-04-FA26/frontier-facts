"use client"
import React from 'react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

export const A = ({ children }) => <span className='acc-span'>{children}</span>
export const Narrative = ({ children, body }) => (
  <Accordion className='my-8' type='single' collapsible>
    <AccordionItem value='item-1'>
      <AccordionTrigger icon={!!body}>{children}</AccordionTrigger>
      {body && <AccordionContent>{body}</AccordionContent>}
    </AccordionItem>
  </Accordion>
)

export const Section = ({ title, children }) => (
  <section className='my-10' aria-label={title}>
    <h2 className='tag !px-1 mb-3'><div className='tag-box' />{title}</h2>
    <div className='text-[15px] sm:text-[17px] leading-7 text-[#cfcfc0] font-a1 max-w-[760px]'>{children}</div>
  </section>
)

export const ExtLink = ({ href, children }) => (
  <a href={href} target='_blank' rel='noopener noreferrer' className='text-[--primary-text] underline underline-offset-4 hover:opacity-80'>{children}</a>
)
