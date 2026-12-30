import { createRequire } from 'node:module';

export function getStaticPaths() {
  return ['400', '800'].map((width) => ({ params: { width } }));
}
/** @type {import('astro').APIRoute} */
export const GET = async ({ params }) => {
  const sharp = createRequire(import.meta.resolve('astro'))('sharp');
  const buffer = await sharp('public/cover.png')
    .resize({ width: Number(params.width) })
    .webp({ quality: 91 })
    .toBuffer();
  return new Response(new Uint8Array(buffer), {
    headers: { 'Content-Type': 'image/webp' },
  });
};
