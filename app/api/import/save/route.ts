import { NextRequest, NextResponse } from 'next/server';
import { parseFarmTogetherSave } from '../../../../lib/farm-together-parser';

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'file is required' }, { status: 400 });
  if (!/\.(data|bak)$/i.test(file.name)) return NextResponse.json({ error: 'Only .data and .bak files are accepted' }, { status: 400 });
  if (file.size > 20 * 1024 * 1024) return NextResponse.json({ error: 'File is too large' }, { status: 413 });
  try { return NextResponse.json({ fileName: file.name, size: file.size, parsed: parseFarmTogetherSave(new Uint8Array(await file.arrayBuffer())) }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to parse save' }, { status: 422 }); }
}
