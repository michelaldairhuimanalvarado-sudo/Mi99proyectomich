import type { Metadata, Viewport } from 'next';
import type { CSSProperties } from 'react';
import './globals.css';
import { CartProvider } from '@/components/cart-provider';
import { getPublicSettings } from '@/lib/store';
import { DEFAULT_SETTINGS } from '@/lib/defaults';

export const metadata: Metadata = {
  title: 'MICH LUXE — Elegancia atemporal',
  description:
    'MICH LUXE: tienda virtual de lujo. Piezas seleccionadas, compra sencilla y envíos con seguimiento.',
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#08070a',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let settings = DEFAULT_SETTINGS;
  try {
    settings = await getPublicSettings();
  } catch {
    /* si el almacenamiento no responde, se usan los valores por defecto */
  }

  const themeVars = {
    '--bg': settings.backgroundColor || '#08070a',
    '--gold': settings.accentColor || '#d4af37',
    '--text': settings.primaryColor || '#f6f3ec',
  } as CSSProperties;

  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Jost:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={themeVars}>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
