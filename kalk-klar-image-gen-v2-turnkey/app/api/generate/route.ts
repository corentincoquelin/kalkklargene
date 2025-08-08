export const runtime = 'nodejs';
import OpenAI from 'openai';
import { NextRequest, NextResponse } from 'next/server';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const imageFile = form.get('image') as File | null;
    const prompt = (form.get('prompt') as string) || '';
    const size = (form.get('size') as string) || '1024x1024';
    const mode = (form.get('mode') as string) || 'edit';
    const maskFile = form.get('mask') as File | null;

    if (!prompt) return NextResponse.json({ error: 'Prompt manquant' }, { status: 400 });

    const toBuffer = async (f: File | null) => (f ? Buffer.from(await f.arrayBuffer()) : undefined);
    const imageBuffer = await toBuffer(imageFile);
    const maskBuffer = await toBuffer(maskFile);

    let outBase64: string | undefined;

    if (mode === 'generate') {
      const resp = await client.images.generate({
        model: 'gpt-image-1',
        prompt,
        size
      });
      outBase64 = resp.data?.[0]?.b64_json as string | undefined;
    } else {
      if (!imageBuffer) return NextResponse.json({ error: 'Image source requise pour le mode edit' }, { status: 400 });
      const resp = await client.images.edits({
        model: 'gpt-image-1',
        prompt,
        image: [{ name: 'photo.png', data: imageBuffer }],
        ...(maskBuffer ? { mask: { name: 'mask.png', data: maskBuffer } } : {}),
        size
      });
      outBase64 = resp.data?.[0]?.b64_json as string | undefined;
    }

    if (!outBase64) return NextResponse.json({ error: 'Réponse image vide' }, { status: 500 });
    return NextResponse.json({ imageBase64: outBase64 });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err?.message || 'Erreur serveur' }, { status: 500 });
  }
}
