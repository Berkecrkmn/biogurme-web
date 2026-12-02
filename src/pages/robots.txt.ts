import { absolute, previewBuild } from '../lib/pages';

export function GET() {
  const lines = ['User-agent: *', 'Disallow: /api/'];
  if (!previewBuild) lines.push(`Sitemap: ${absolute('/sitemap_index.xml')}`);
  return new Response(`${lines.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
