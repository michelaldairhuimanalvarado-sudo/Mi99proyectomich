'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import ImageField from './image-field';
import type { PaymentMethod, Settings } from '@/lib/types';

type Props = { settings: Settings; backend: 'supabase' | 'local' };

export default function SettingsManager({ settings, backend }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<Settings>({ ...settings, sessionSecret: undefined });
  const [methods, setMethods] = useState<PaymentMethod[]>(settings.paymentMethods || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateMethod(index: number, patch: Partial<PaymentMethod>) {
    setMethods((current) =>
      current.map((method, position) => (position === index ? { ...method, ...patch } : method)),
    );
  }

  function addMethod() {
    setMethods((current) => [
      ...current,
      {
        id: `metodo-${Date.now().toString(36)}`,
        name: 'Nuevo método',
        description: '',
        enabled: true,
      },
    ]);
  }

  function removeMethod(index: number) {
    setMethods((current) => current.filter((_, position) => position !== index));
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, paymentMethods: methods }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'No pudimos guardar los ajustes.');
      setNotice('Ajustes guardados. La tienda ya muestra los cambios.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Ajustes de la tienda</h1>
          <p className="muted">
            {backend === 'supabase'
              ? 'Guardado permanente en Supabase'
              : 'Guardado local temporal (conecta Supabase para persistencia)'}
          </p>
        </div>
      </header>

      {notice && <div className="notice notice-ok">{notice}</div>}
      {error && <div className="notice notice-error">{error}</div>}

      <form onSubmit={save} className="form-grid">
        <section className="admin-block">
          <div className="admin-block-head"><h2>Marca</h2></div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="s-store">Nombre de la tienda</label>
              <input id="s-store" className="input" value={form.storeName} onChange={(e) => update('storeName', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="s-logo-text">Texto del logo</label>
              <input id="s-logo-text" className="input" value={form.logoText} onChange={(e) => update('logoText', e.target.value)} />
            </div>
          </div>
          <ImageField label="Logo (imagen)" value={form.logoUrl} onChange={(url) => update('logoUrl', url)} hint="Si está vacío se usa el texto del logo." />
          <div className="field">
            <label htmlFor="s-announce">Anuncio superior</label>
            <input id="s-announce" className="input" value={form.announcement} onChange={(e) => update('announcement', e.target.value)} placeholder="Envío gratis desde $150" />
          </div>
        </section>

        <section className="admin-block">
          <div className="admin-block-head"><h2>Banner principal</h2></div>
          <ImageField label="Imagen del banner" value={form.bannerImageUrl} onChange={(url) => update('bannerImageUrl', url)} hint="Formato horizontal, mínimo 1600 px de ancho." />
          <div className="form-row">
            <div className="field">
              <label htmlFor="s-banner-title">Título</label>
              <input id="s-banner-title" className="input" value={form.bannerTitle} onChange={(e) => update('bannerTitle', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="s-banner-sub">Subtítulo</label>
              <input id="s-banner-sub" className="input" value={form.bannerSubtitle} onChange={(e) => update('bannerSubtitle', e.target.value)} />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="s-cta-text">Texto del botón</label>
              <input id="s-cta-text" className="input" value={form.bannerCtaText} onChange={(e) => update('bannerCtaText', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="s-cta-link">Enlace del botón</label>
              <input id="s-cta-link" className="input" value={form.bannerCtaLink} onChange={(e) => update('bannerCtaLink', e.target.value)} placeholder="/tienda" />
            </div>
          </div>
        </section>

        <section className="admin-block">
          <div className="admin-block-head"><h2>Bienvenida</h2></div>
          <div className="field">
            <label htmlFor="s-welcome-title">Título de bienvenida</label>
            <input id="s-welcome-title" className="input" value={form.welcomeTitle} onChange={(e) => update('welcomeTitle', e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="s-welcome-msg">Mensaje de bienvenida</label>
            <textarea id="s-welcome-msg" className="input" rows={3} value={form.welcomeMessage} onChange={(e) => update('welcomeMessage', e.target.value)} />
          </div>
        </section>

        <section className="admin-block">
          <div className="admin-block-head"><h2>Colores</h2></div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="s-primary">Color principal (dorado)</label>
              <input id="s-primary" className="input" type="color" value={form.primaryColor} onChange={(e) => update('primaryColor', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="s-accent">Color de acento</label>
              <input id="s-accent" className="input" type="color" value={form.accentColor} onChange={(e) => update('accentColor', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="s-bg">Fondo</label>
              <input id="s-bg" className="input" type="color" value={form.backgroundColor} onChange={(e) => update('backgroundColor', e.target.value)} />
            </div>
          </div>
        </section>

        <section className="admin-block">
          <div className="admin-block-head"><h2>Moneda y envíos</h2></div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="s-currency">Moneda</label>
              <input id="s-currency" className="input" value={form.currency} onChange={(e) => update('currency', e.target.value)} placeholder="USD" />
            </div>
            <div className="field">
              <label htmlFor="s-symbol">Símbolo</label>
              <input id="s-symbol" className="input" value={form.currencySymbol} onChange={(e) => update('currencySymbol', e.target.value)} placeholder="$" />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="s-shipping">Costo de envío</label>
              <input id="s-shipping" className="input" type="number" min="0" step="0.01" value={form.shippingCost} onChange={(e) => update('shippingCost', Number(e.target.value))} />
            </div>
            <div className="field">
              <label htmlFor="s-free">Envío gratis desde</label>
              <input id="s-free" className="input" type="number" min="0" step="0.01" value={form.freeShippingThreshold} onChange={(e) => update('freeShippingThreshold', Number(e.target.value))} />
            </div>
          </div>
        </section>

        <section className="admin-block">
          <div className="admin-block-head"><h2>Contacto y pie de página</h2></div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="s-email">Correo de contacto</label>
              <input id="s-email" className="input" type="email" value={form.contactEmail} onChange={(e) => update('contactEmail', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="s-wa">WhatsApp</label>
              <input id="s-wa" className="input" value={form.whatsapp} onChange={(e) => update('whatsapp', e.target.value)} placeholder="+51 999 999 999" />
            </div>
            <div className="field">
              <label htmlFor="s-ig">Instagram</label>
              <input id="s-ig" className="input" value={form.instagram} onChange={(e) => update('instagram', e.target.value)} placeholder="@michluxe" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="s-footer">Texto del pie</label>
            <input id="s-footer" className="input" value={form.footerText} onChange={(e) => update('footerText', e.target.value)} />
          </div>
        </section>

        <section className="admin-block">
          <div className="admin-block-head"><h2>Métodos de pago</h2></div>
          <p className="hint">Los métodos activos aparecen en el proceso de compra. La confirmación del pago se gestiona desde Pedidos.</p>
          <div className="method-list">
            {methods.map((method, index) => (
              <div key={`${method.id}-${index}`} className="method-row">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={method.enabled}
                    onChange={(e) => updateMethod(index, { enabled: e.target.checked })}
                  />
                  <span>Activo</span>
                </label>
                <input className="input" value={method.name} onChange={(e) => updateMethod(index, { name: e.target.value })} placeholder="Nombre" />
                <input className="input" value={method.description} onChange={(e) => updateMethod(index, { description: e.target.value })} placeholder="Descripción" />
                <button type="button" className="btn btn-ghost btn-xs danger" onClick={() => removeMethod(index)}>
                  Quitar
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={addMethod}>
            Añadir método de pago
          </button>
        </section>

        <section className="admin-block">
          <div className="admin-block-head"><h2>Mantenimiento</h2></div>
          <label className="check">
            <input type="checkbox" checked={form.maintenanceMode} onChange={(e) => update('maintenanceMode', e.target.checked)} />
            <span>Activar modo mantenimiento (la tienda deja de mostrarse al público)</span>
          </label>
          <div className="field">
            <label htmlFor="s-maint-msg">Mensaje de mantenimiento</label>
            <textarea id="s-maint-msg" className="input" rows={2} value={form.maintenanceMessage} onChange={(e) => update('maintenanceMessage', e.target.value)} />
          </div>
        </section>

        <div className="form-actions">
          <button type="submit" className="btn btn-gold" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar ajustes'}
          </button>
        </div>
      </form>
    </>
  );
}
