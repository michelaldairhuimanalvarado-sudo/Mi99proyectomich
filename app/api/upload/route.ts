import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { getCurrentAdmin } from '@/lib/auth';

const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Solo administradores pueden subir imágenes.' }, { status: 403 });
  }

  let form: FormData | null = null;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: 'No se recibió ningún archivo.' }, { status: 400 });
  }

  const file = form?.get('file');
  if (!file || typeof file === 'string') {
    return NextResponse.json({ error: 'No se recibió ningún archivo.' }, { status: 400 });
  }
  if (!file.type.startsWith('image/')) {
    return NextResponse.json({ error: 'El archivo debe ser una imagen.' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'La imagen no debe superar 8 MB.' }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const store = await getStore();
    const url = await store.saveImage({
      name: file.name || 'imagen',
      contentType: file.type,
      data: buffer,
    });
    return NextResponse.json({ ok: true, url });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos guardar la imagen: ${message}` }, { status: 500 });
  }
}
