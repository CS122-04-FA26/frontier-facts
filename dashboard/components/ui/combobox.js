"use client"
import * as React from "react"
import { Check, ChevronDown } from "lucide-react"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

// options: [{label, value}]; value: selected option value
export function Combobox({ options = [], value = "", setValue, className, label = "Country", placeholder = "Search..." }) {
  const [open, setOpen] = React.useState(false)
  const current = options.find((o) => o.value === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label={`${label}: ${current?.label ?? 'none'}. Change selection`}
        className={`font-a1 w-full gap-1 cursor-default flex justify-center bg-transparent whitespace-nowrap overflow-auto group text-[--secondary-text] hover:text-[--primary-text] uppercase h-[80px] md:h-auto text-[12px] items-center px-3 py-2.5 no-underline border-l border-l-[--primary-border] md:border-l-0 md:border-t md:border-t-[--primary-border] ${className ?? ''}`}>
        {current ? current.label : label}
        <ChevronDown size={18} />
      </PopoverTrigger>
      <PopoverContent className="z-50 w-[215px] max-h-[300px] overflow-hidden bg-[--primary-text] shadow-md border-t border-t-[--primary-border]">
        <Command>
          <CommandInput placeholder={placeholder} aria-label={`Search ${label.toLowerCase()}`} />
          <CommandList>
            <CommandEmpty>Not found..</CommandEmpty>
            <CommandGroup>
              {options.map((o) => (
                <CommandItem key={o.value} value={o.label}
                  onSelect={() => { setValue(o.value); setOpen(false) }}>
                  {value === o.value ? <Check className="mr-1.5" /> : <div className='w-3 h-3 mr-2' />}
                  {o.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
