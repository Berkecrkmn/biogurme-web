import type { APIRoute, GetStaticPaths } from 'astro';
import { absolute, pages, previewBuild } from '../lib/pages';

const sections = ['page', 'satis-noktalari', 'sss', 'tarifler', 'urunlerimiz'];

export const getStaticPaths = (() => [
  { params: { sitemap: 'sitemap_index' } },
  ...sections.map(section => ({ params: { sitemap: `${section}-sitemap` } })),
]) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const section = params.sitemap?.replace(/-sitemap$/, '');
  const index = section === 'sitemap_index';
  const root = index ? 'sitemapindex' : 'urlset';
  const entries = previewBuild ? [] : index
    ? sections.map(name => `<sitemap><loc>${absolute(`/${name}-sitemap.xml`)}</loc></sitemap>`)
    : pages.filter(page => section === 'page' ? page.path.split('/').filter(Boolean).length < 2 : page.path.startsWith(`/${section}/`) && page.path !== `/${section}/`)
      .map(page => `<url><loc>${absolute(page.path)}</loc>${page.lastModified ? `<lastmod>${page.lastModified}</lastmod>` : ''}</url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</${root}>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
