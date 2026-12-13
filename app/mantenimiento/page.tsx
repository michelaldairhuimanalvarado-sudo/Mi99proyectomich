import Link from 'next/link';
import { getPublicSettings } from '@/lib/store';
import { DEFAULT_SETTINGS } from '@/lib/defaults';

export const dynamic = 'force-dynamic';

export default async function MantenimientoPage() {
  let settings = DEFAULT_SETTINGS;
  try {
    settings = await getPublicSettings();
  } catch {
    /* valores por defecto */
  }

  return (
    <main className="maintenance">
      <div className="maintenance-inner">
        <span className="brand-mark">{settings.logoText || settings.storeName}</span>
        <span className="brand-sub">Elegancia atemporal</span>
        <h1>Volvemos muy pronto</h1>
        <p>{settings.maintenanceMessage}</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 24 }}>
          {settings.contactEmail ? (
            <a href={`mailto:${settings.contactEmail}`} className="btn btn-gold btn-sm">
              Escribir a la boutique
            </a>
          ) : null}
          <Link href="/login?next=/admin" className="btn btn-ghost btn-sm">
            Acceso administrador
          </Link>
        </div>
      </div>
    </main>
  );
}
