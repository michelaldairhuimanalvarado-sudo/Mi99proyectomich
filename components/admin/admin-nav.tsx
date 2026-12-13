'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/admin', label: 'Resumen' },
  { href: '/admin/productos', label: 'Productos' },
  { href: '/admin/categorias', label: 'Categorías' },
  { href: '/admin/pedidos', label: 'Pedidos' },
  { href: '/admin/clientes', label: 'Clientes y administradores' },
  { href: '/admin/ajustes', label: 'Ajustes de la tienda' },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="admin-nav" aria-label="Secciones de administración">
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`admin-nav-btn${pathname === link.href ? ' active' : ''}`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
