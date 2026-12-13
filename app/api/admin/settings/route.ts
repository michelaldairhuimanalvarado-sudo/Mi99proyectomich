import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { getCurrentAdmin } from '@/lib/auth';
import type { PaymentMethod, Settings } from '@/lib/types';

const TEXT_KEYS = [
  'storeName',
  'logoText',
  'logoUrl',
  'bannerImageUrl',
  'bannerTitle',
  'bannerSubtitle',
  'bannerCtaText',
  'bannerCtaLink',
  'welcomeTitle',
  'welcomeMessage',
  'announcement',
  'primaryColor',
  'accentColor',
  'backgroundColor',
  'currency',
  'currencySymbol',
  'contactEmail',
  'whatsapp',
  'instagram',
  'footerText',
  'maintenanceMessage',
] as const;

export async function PATCH(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acceso exclusivo para administradores.' }, { status: 403 });

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });
  }

  const patch: Partial<Settings> = {};

  for (const key of TEXT_KEYS) {
    if (body?.[key] !== undefined) {
      (patch as Record<string, unknown>)[key] = String(body[key]);
    }
  }

  if (body?.shippingCost !== undefined) {
    const value = Number(body.shippingCost);
    if (!Number.isFinite(value) || value < 0) {
      return NextResponse.json({ error: 'El costo de envío no es válido.' }, { status: 400 });
    }
    patch.shippingCost = value;
  }

  if (body?.freeShippingThreshold !== undefined) {
    const value = Number(body.freeShippingThreshold);
    if (!Number.isFinite(value) || value < 0) {
      return NextResponse.json({ error: 'El monto de envío gratis no es válido.' }, { status: 400 });
    }
    patch.freeShippingThreshold = value;
  }

  if (body?.maintenanceMode !== undefined) {
    patch.maintenanceMode = Boolean(body.maintenanceMode);
  }

  if (Array.isArray(body?.paymentMethods)) {
    const methods: PaymentMethod[] = body.paymentMethods
      .map((method: any) => ({
        id: String(method?.id || '').trim(),
        name: String(method?.name || '').trim(),
        description: String(method?.description || '').trim(),
        enabled: Boolean(method?.enabled),
      }))
      .filter((method: PaymentMethod) => method.id.length > 0 && method.name.length > 0);
    patch.paymentMethods = methods;
  }

  try {
    const store = await getStore();
    const settings = await store.saveSettings(patch);
    const { sessionSecret, ...publicSettings } = settings;
    void sessionSecret;
    return NextResponse.json({ ok: true, settings: publicSettings });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos guardar los ajustes: ${message}` }, { status: 500 });
  }
}
