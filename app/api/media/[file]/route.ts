import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';

const DIR = path.join(process.cwd(), 'data', 'uploads');

const TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  avif: 'image/avif',
};

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ file: string }> },
) {
  const { file } = await ctx.params;
  const safe = path.basename(String(file || ''));
  if (!safe || safe.startsWith('.')) {
    return NextResponse.json({ error: 'Archivo no válido.' }, { status: 400 });
  }
  try {
    const data = await fs.readFile(path.join(DIR, safe));
    const ext = safe.split('.').pop()?.toLowerCase() || '';
    return new NextResponse(new Uint8Array(data), {
      headers: {
        'Content-Type': TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Imagen no encontrada.' }, { status: 404 });
  }
}
