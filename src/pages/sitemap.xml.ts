import { getPublishedPosts, postsByCategory, postUrl, SITE, tagCounts, tagUrl, fmtDate } from '../lib/posts';
import { categoryUrl } from '../lib/categories';
import { pages } from '../lib/library';

export async function GET() {
  const posts = await getPublishedPosts();
  function entry(path: string, date?: Date) {
    const url = new URL(path, SITE.url).href.replaceAll('&', '&amp;');
    return `<url><loc>${url}</loc>${date ? '<lastmod>' + fmtDate(date) + '</lastmod>' : ''}</url>`;
  }
  const entries = [
    entry('/'), entry('/archive/'), entry('/about/'),
    ...pages.map(page => entry(page.path)),
    ...postsByCategory(posts).map(({category}) => entry(categoryUrl(category))),
    ...posts.map(p => entry(postUrl(p), p.data.updated ?? p.data.date)),
    ...tagCounts(posts).filter(([, count]) => count > 1).map(([tag]) => entry(tagUrl(tag))),
  ];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
