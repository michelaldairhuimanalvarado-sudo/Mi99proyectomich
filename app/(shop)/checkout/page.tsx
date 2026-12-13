import Link from 'next/link';
import CheckoutForm from '@/components/checkout-form';
import { getCurrentUser } from '@/lib/auth';
import { getPublicSettings } from '@/lib/store';
import { DEFAULT_SETTINGS } from '@/lib/defaults';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  let settings = DEFAULT_SETTINGS;
  try {
    settings = await getPublicSettings();
  } catch {
    /* valores por defecto */
  }
  const user = await getCurrentUser();

  return (
    <div className="container">
      <section className="section-tight">
        <p className="eyebrow">Paso final</p>
        <h1 style={{ fontSize: 'clamp(1.7rem, 4vw, 2.4rem)' }}>Finalizar compra</h1>
      </section>

      {user ? (
        <CheckoutForm
          symbol={settings.currencySymbol || '$'}
          shippingCost={settings.shippingCost}
          freeShippingThreshold={settings.freeShippingThreshold}
          paymentMethods={settings.paymentMethods.filter((method) => method.enabled)}
          user={{
            name: user.name,
            email: user.email,
            phone: user.phone,
            address: user.address,
            city: user.city,
          }}
        />
      ) : (
        <div className="card" style={{ maxWidth: 520 }}>
          <h3 style={{ fontSize: '1.3rem', marginBottom: 8 }}>Inicia sesión para comprar</h3>
          <p className="muted small">
            Crea tu cuenta o inicia sesión para completar la compra y guardar tu historial. Tu carrito se conserva.
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
            <Link href="/login?next=/checkout" className="btn btn-gold">
              Iniciar sesión
            </Link>
            <Link href="/registro?next=/checkout" className="btn">
              Crear cuenta
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
