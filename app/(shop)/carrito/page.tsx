import CartView from '@/components/cart-view';
import { getPublicSettings } from '@/lib/store';
import { DEFAULT_SETTINGS } from '@/lib/defaults';

export const dynamic = 'force-dynamic';

export default async function CarritoPage() {
  let settings = DEFAULT_SETTINGS;
  try {
    settings = await getPublicSettings();
  } catch {
    /* valores por defecto */
  }

  return (
    <div className="container">
      <section className="section-tight">
        <p className="eyebrow">Tu selección</p>
        <h1 style={{ fontSize: 'clamp(1.7rem, 4vw, 2.4rem)' }}>Carrito de compras</h1>
      </section>
      <CartView
        symbol={settings.currencySymbol || '$'}
        shippingCost={settings.shippingCost}
        freeShippingThreshold={settings.freeShippingThreshold}
      />
    </div>
  );
}
