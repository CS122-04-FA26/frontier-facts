"use client"
import React, { useEffect, useState } from 'react'
import NumberFlow from '@number-flow/react'
import { isNum } from '@/lib/data'

export const Counter = ({ value, decimals = 0, suffix = '', prefix = '', className }) => {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setShown(isNum(value) ? value : 0), 150)
    return () => clearTimeout(t)
  }, [value])
  if (!isNum(value)) return <span className={className}>n/a</span>
  return (
    <NumberFlow className={className} value={shown} prefix={prefix} suffix={suffix}
      format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }} />
  )
}
