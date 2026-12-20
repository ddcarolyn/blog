import { fmtDate, getPublishedPosts, postUrl, tagAliases } from '../lib/posts';
import { getCategory } from '../lib/categories';
import { getNotes, getTools, question, studies } from '../lib/library';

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
      tags: [question(post), ...tags, ...[...tagAliases].filter(([, name]) => tags.includes(name)).map(([alias]) => alias)],
      sections: sections.map((text, i) => ({ text, id: anchors[i] ?? '' })),
    };
  }));
  const extra = (title:string, category:string, url:string, description:string, date:Date, tags:string[]=[]) => ({
    title, category, url, description, date:fmtDate(date), tags:[category,...tags],
    sections:[{text:description,id:''}],
  });
  const notes = (await getNotes()).map(n=> extra(n.data.title,'研究随笔','/notes/#'+n.slug,n.text,n.data.date,n.data.tags));
  const tools = (await getTools(posts)).map(t=>extra(t.name,'工具箱','/tools/#'+t.id,t.use,
    posts.find(p=>p.slug===t.source)!.data.date,[t.type]));
  const updates = studies(posts).map(s=>extra(s.question,'研究进展','/updates/#'+s.post.slug,
    s.log.map(l=>l.text).join(' ')+' '+(s.next||''),s.recent.date,[s.status]));
  return Response.json([...index,...tools,...notes,...updates]);
}
