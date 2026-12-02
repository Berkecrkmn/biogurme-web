import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  site: 'https://www.biogurme.com.tr',
  output: 'static',
  session: false,
  trailingSlash: 'always',
  adapter: node({ mode: 'standalone', bodySizeLimit: 32768 }),
  redirects: {
    '/nerede-bulurum/': { status: 301, destination: '/satis-noktalari/' },
    '/sss/': { status: 301, destination: '/sikca-sorulan-sorular/' },
  },
});
