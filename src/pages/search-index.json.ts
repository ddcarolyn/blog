import { fmtDate, getPublishedPosts, postUrl, tagAliases } from '../lib/posts';
import { getCategory } from '../lib/categories';

export async function GET() {
  const posts = await getPublishedPosts();
  const index = await Promise.all(posts.map(async post => {
    const { headings, remarkPluginFrontmatter } = await post.render();
    const anchors = ['', ...headings.filter(h => h.depth === 2).map(h => h.slug)];
    const sections: string[] = remarkPluginFrontmatter.searchSections;
    const { title, date, category, description, tags } = post.data;
    return {
      title, date: fmtDate(date), category: getCategory(category)?.name ?? '',
      description: description ?? '', url: postUrl(post),
      tags: [...tags, ...[...tagAliases].filter(([, name]) => tags.includes(name)).map(([alias]) => alias)],
      sections: sections.map((text, i) => ({ text, id: anchors[i] ?? '' })),
    };
  }));
  return Response.json(index);
}
