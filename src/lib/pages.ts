import pageData from '../data/pages.json';

export type Page = (typeof pageData)[number];
export const pages = pageData;
export const siteOrigin = 'https://www.biogurme.com.tr';
export const previewBuild = import.meta.env.PREVIEW_SITE === '1';

export function absolute(path: string) {
  return new URL(path, siteOrigin).href;
}

export function pageTitle(page: Page) {
  return page.title.startsWith('Bio Gurme ') ? page.title : `${page.title} | Bio Gurme`;
}

export function structuredData(page: Page) {
  const website = absolute('/#website');
  const organization = absolute('/#organization');
  const canonical = absolute(page.path);
  const parts = page.path.split('/').filter(Boolean);
  const parentPath = parts[0] === 'sss' ? '/sikca-sorulan-sorular/' : `/${parts[0]}/`;
  const parent = parts.length > 1 ? pages.find(item => item.path === parentPath) : undefined;
  const crumbs = [
    { name: 'Ana Sayfa', item: absolute('/') },
    ...(parent ? [{ name: parent.title, item: absolute(parent.path) }] : []),
    { name: page.heading, item: canonical },
  ];
  const pageType = page.path === '/hakkimizda/' ? 'AboutPage' : page.path === '/iletisim/' ? 'ContactPage' : 'WebPage';
  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'Organization', '@id': organization, name: 'Bio Gurme', url: absolute('/'),
      logo: absolute('/images/biogurme-renkli.svg'), email: 'info@biogurme.com.tr', telephone: '+90 850 377 75 60',
      sameAs: ['https://www.instagram.com/biogurme/', 'https://www.facebook.com/biogurme.tr'],
    },
    { '@type': 'WebSite', '@id': website, url: absolute('/'), name: 'Bio Gurme', inLanguage: 'tr-TR', publisher: { '@id': organization } },
    {
      '@type': pageType, '@id': canonical, url: canonical, name: pageTitle(page), description: page.description,
      inLanguage: 'tr-TR', isPartOf: { '@id': website }, dateModified: page.lastModified || undefined,
      primaryImageOfPage: { '@type': 'ImageObject', url: absolute(page.image.path), width: page.image.width, height: page.image.height },
      breadcrumb: page.path === '/' ? undefined : { '@id': `${canonical}#breadcrumb` },
    },
  ];
  if (page.path !== '/') {
    graph.push({
      '@type': 'BreadcrumbList', '@id': `${canonical}#breadcrumb`,
      itemListElement: crumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })),
    });
  }
  if (page.product) {
    graph.push({
      '@type': 'Product', '@id': `${canonical}#product`, url: canonical, mainEntityOfPage: canonical,
      name: page.heading, image: absolute(page.product.image), description: page.description,
      brand: { '@type': 'Brand', name: 'Bio Gurme' }, sku: page.product.sku,
    });
  }
  if (page.recipe) {
    const recipe = page.recipe;
    graph.push({
      '@type': 'Recipe', '@id': `${canonical}#recipe`, url: canonical, mainEntityOfPage: canonical,
      name: page.heading, image: absolute(recipe.image), description: page.description,
      author: { '@id': organization }, recipeYield: recipe.yield,
      prepTime: recipe.prep ? `PT${recipe.prep}M` : undefined,
      cookTime: recipe.cook ? `PT${recipe.cook}M` : undefined,
      recipeIngredient: recipe.ingredients,
      recipeInstructions: recipe.instructions.map(step => ({ '@type': 'HowToStep', text: step })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
