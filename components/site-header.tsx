'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCart } from './cart-provider';

type HeaderSettings = {
  storeName: string;
  logoUrl: string;
  announcement: string;
};

type HeaderUser = { name: string; role: string } | null;

function IconUser() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4S18.1 16.4 19.5 20" strokeLinecap="round" />
    </svg>
  );
}

function IconBag() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M5 8h14l-1.2 12H6.2L5 8Z" strokeLinejoin="round" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" strokeLinecap="round" />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="11" cy="11" r="6.4" />
      <path d="m16 16 4.5 4.5" strokeLinecap="round" />
    </svg>
  );
}

function IconMenu({ open }: { open: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      {open ? (
        <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
      )}
    </svg>
  );
}

const NAV = [
  { href: '/', label: 'Inicio' },
  { href: '/tienda', label: 'Tienda' },
  { href: '/tienda?oferta=1', label: 'Ofertas' },
  { href: '/cuenta', label: 'Mi cuenta' },
];

export default function SiteHeader({ settings, user }: { settings: HeaderSettings; user: HeaderUser }) {
  const { count, ready } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      {settings.announcement ? <div className="announcement">{settings.announcement}</div> : null}
      <div className="container header-inner">
        <button
          type="button"
          className="icon-btn menu-toggle"
          aria-label="Abrir menú"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <IconMenu open={open} />
        </button>

        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          {settings.logoUrl ? (
            <img src={settings.logoUrl} alt={settings.storeName} className="brand-logo" />
          ) : null}
          {settings.storeName.split(' ').map((word, index) => (
            <span key={`${word}-${index}`} style={index === 0 ? { color: 'var(--text)' } : undefined}>
              {word}{' '}
            </span>
          ))}
        </Link>

        <nav className="nav-links" aria-label="Navegación principal">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>

        <form className="header-search" action="/tienda" method="get" role="search">
          <input type="search" name="q" placeholder="Buscar productos…" aria-label="Buscar productos" />
          <button type="submit" className="icon-btn" aria-label="Buscar">
            <IconSearch />
          </button>
        </form>

        <div className="header-actions">
          {user?.role === 'admin' ? (
            <Link href="/admin" className="icon-btn" title="Panel de administración">
              Admin
            </Link>
          ) : null}
          <Link href={user ? '/cuenta' : '/login'} className="icon-btn" title={user ? 'Mi perfil' : 'Ingresar'}>
            <IconUser />
            <span>{user ? user.name.split(' ')[0] : 'Ingresar'}</span>
          </Link>
          <Link href="/carrito" className="icon-btn" title="Carrito">
            <IconBag />
            <span>Carrito</span>
            {ready && count > 0 ? <span className="cart-count">{count}</span> : null}
          </Link>
        </div>
      </div>

      {open ? (
        <div className="container" style={{ paddingBottom: 16 }}>
          <nav className="nav-links" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, marginLeft: 0 }}>
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                {item.label}
              </Link>
            ))}
            {user?.role === 'admin' ? (
              <Link href="/admin" onClick={() => setOpen(false)}>
                Administración
              </Link>
            ) : null}
          </nav>
          <form action="/tienda" method="get" role="search" style={{ marginTop: 12, display: 'flex', gap: 8 }}>
            <input type="search" name="q" placeholder="Buscar productos…" aria-label="Buscar productos" />
            <button type="submit" className="icon-btn" aria-label="Buscar">
              <IconSearch />
            </button>
          </form>
        </div>
      ) : null}
    </header>
  );
}
