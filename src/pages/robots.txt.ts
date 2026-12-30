import { root } from '../data/site';
export function GET() {
  return new Response(
    'User-agent: *\nAllow: /\nSitemap: ' + root + 'sitemap.xml\n',
  );
}
