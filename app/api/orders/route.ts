import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Debes iniciar sesión.' }, { status: 401 });
  const store = await getStore();
  const orders = await store.listOrders(user.id);
  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Inicia sesión para completar tu pedido.' }, { status: 401 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });
  }

  const rawItems = Array.isArray(body?.items) ? body.items : [];
  const items = rawItems
    .map((item: any) => ({
      productId: String(item?.productId || ''),
      quantity: Math.max(1, Math.min(99, Number(item?.quantity) || 1)),
    }))
    .filter((item: { productId: string }) => item.productId.length > 0);

  if (items.length === 0) {
    return NextResponse.json({ error: 'Tu carrito está vacío.' }, { status: 400 });
  }

  const customerName = String(body?.customerName || '').trim();
  const customerEmail = String(body?.customerEmail || '').trim().toLowerCase();
  const address = String(body?.address || '').trim();
  const paymentMethod = String(body?.paymentMethod || '').trim();

  if (!customerName || !customerEmail || !address) {
    return NextResponse.json({ error: 'Completa nombre, correo y dirección.' }, { status: 400 });
  }
  if (!paymentMethod) {
    return NextResponse.json({ error: 'Selecciona un método de pago.' }, { status: 400 });
  }

  try {
    const store = await getStore();
    const order = await store.createOrder({
      userId: user.id,
      customerName,
      customerEmail,
      customerPhone: String(body?.customerPhone || '').trim(),
      address,
      city: String(body?.city || '').trim(),
      notes: String(body?.notes || '').trim(),
      paymentMethod,
      items,
    });
    return NextResponse.json({ ok: true, order });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos registrar tu pedido: ${message}` }, { status: 500 });
  }
}
