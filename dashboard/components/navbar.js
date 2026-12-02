"use client"
import React from 'react';
import { DecryptText } from './decrypt';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/', label: 'Home' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/about', label: 'About' },
]

export const Navbar = () => {
  const pathname = usePathname();
  return (
    <div className="fixed top-2 px-3 z-[100] w-full flex items-center justify-between h-[40px] pointer-events-none">
      <Link href="/" aria-label="Frontier Facts home" className='pointer-events-auto'><DecryptText className='navbar-box font-mono backdrop-blur-[10px] flex-1' text='Frontier Facts' /></Link>
      <nav aria-label="Main" className="flex relative backdrop-blur-[10px] pointer-events-auto">
        {links.map((l) => (
          <Link key={l.href} href={l.href} aria-current={pathname === l.href ? 'page' : undefined} className='group'>
            <DecryptText className={`navbar-box ${pathname === l.href ? '!text-[--primary-text]' : ''}`} text={l.label} />
          </Link>
        ))}
      </nav>
    </div>
  );
}
