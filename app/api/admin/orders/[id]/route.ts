import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { getCurrentAdmin } from '@/lib/auth';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/types';

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acceso exclusivo para administradores.' }, { status: 403 });

  const { id } = await ctx.params;
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });
  }

  const status = String(body?.status || '') as OrderStatus;
  if (!ORDER_STATUSES.includes(status)) {
    return NextResponse.json({ error: 'Estado de pedido no válido.' }, { status: 400 });
  }

  try {
    const store = await getStore();
    const order = await store.updateOrderStatus(id, status);
    return NextResponse.json({ ok: true, order });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos actualizar el pedido: ${message}` }, { status: 500 });
  }
}
