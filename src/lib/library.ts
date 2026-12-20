import { getCollection } from 'astro:content';
import { getPublishedPosts, postUrl, type Post } from './posts';

export const pages = [
  { path: '/map/', title: '知识地图', intro: '按问题找文章，也能找到配套的工具和后续记录。' },
  { path: '/tools/', title: '工具箱', intro: '从文章里挑出来的模板、提示词和检查清单。展开就能复制，也可以回到原文看用法。' },
  { path: '/notes/', title: '研究随笔', intro: '读到一半冒出来的问题，做完一件事才想明白的道理，都先记在这里。' },
  { path: '/updates/', title: '研究进展', intro: '翻回旧文章，看看哪些判断有了新证据，哪些问题还等着答案。' },
];

const topics = [
  { id:'market', title:'找市场机会', text:'一条海外热点，一堆用户吐槽，哪一条值得花钱验证？', color:'#c2562f' },
  { id:'store', title:'经营独立站', text:'开店前先查清钱能不能到账，交接时再查清代码留在谁手里。', color:'#a47a37' },
  { id:'site', title:'搭建与维护网站', text:'从接手代码到限制访问，给自己和团队留一份操作记录。', color:'#2a6f97' },
  { id:'research', title:'用 AI 做研究', text:'看一份调研是怎么做出来的，也看看新工具到底省了哪一步。', color:'#8562b3' },
  { id:'focus', title:'推进长期任务', text:'从每天忙完却没成就感说起，试着把一个长任务拆到今天。', color:'#3f7d4f' },
];
const defaults: Record<string,string> = { work:'market', build:'site', ai:'research', books:'research', growth:'focus' };
const questions: Record<string,string> = {
  'kfc-color-collab':'肯德基送穿戴甲，这笔钱花得值吗？',
  'mechanical-keyboard-research':'隔着屏幕，怎么从评论里读懂键盘手感？',
  'shopify-payment-currency-hongkong-guide':'香港公司开 Shopify，为什么能收款却开不了想用的渠道？',
  'shopify-theme-audit':'外包交接时，怎么查清 Shopify 主题到底改了哪些地方？',
  'feishu-login-cloudflare-pages':'团队内部的页面，怎么让同事用飞书扫码进入？',
  'cloudflare-access-private-subsite-guide':'想让几位朋友看私密页面，怎么给网站加一把锁？',
  'reading-yage-ai-design-workflow':'AI 画完了界面，为什么改稿还是那么贵？',
  'why-busy-but-no-accomplishment':'每天都很忙，为什么到了下班却说不出做成了什么？',
  'attention-toolkit':'明天一开电脑，怎么接着今天的进度做下去？',
};
export const question = (post: Post) => post.data.question || questions[post.slug] || post.data.title;

export async function knowledge() {
  const posts = await getPublishedPosts();
  const groups = [...topics, {id:'more', title:'其他问题',text:'还在整理的笔记。',color:'#777'}]
    .map(topic => ({ ...topic, posts: posts.filter(p => {
      const values = p.data.topics?.length ? p.data.topics : [p.data.category ? defaults[p.data.category] : 'more'];
      return values.includes(topic.id) || (topic.id === 'more' && !values.some(id => topics.some(t=>t.id===id)));
    }) })).filter(t => t.posts.length);
  return { posts, groups };
}

export async function getNotes() {
  const notes = await getCollection('notes', ({data}) => !data.draft);
  const posts = await getPublishedPosts();
  return Promise.all(notes.sort((a,b) => b.data.date.getTime()-a.data.date.getTime())
    .filter(n => !n.data.source || posts.some(p=>p.slug===n.data.source))
    .map(async note => {
      const source = posts.find(p=>p.slug===note.data.source);
      const { Content, remarkPluginFrontmatter } = await note.render();
      const excerpt = note.data.excerpt;
      const paragraph = excerpt ? source?.body.split(/\n\s*\n/).find(p=>p.includes(excerpt)) : undefined;
      const quote = paragraph && excerpt ? paragraph.slice(paragraph.lastIndexOf('。',paragraph.indexOf(excerpt))+1).trim().replaceAll('**','') : '';
      if (excerpt && !quote) throw Error('找不到随笔摘录 '+note.slug);
      return { ...note, source, Content, quote, text:[quote,...remarkPluginFrontmatter.searchSections].filter(Boolean).join(' ') };
    }));
}
export function studies(posts: Post[]) {
  return posts.flatMap(post => {
    const r = post.data.research;
    if (!r) return [];
    const log = [...r.log].sort((a,b) => b.date.getTime()-a.date.getTime());
    return [{ ...r, post, log, recent: log[0] }];
  }).sort((a,b) => b.recent.date.getTime()-a.recent.date.getTime());
}

type Resource = {
  id: string; type: '模板' | '提示词' | '检查清单'; name: string; use: string;
  source: string; section: string; mode?: 'pre' | 'list';
};
const resources: Resource[] = [
  {id:'collab',type:'提示词',name:'联名打样前，先算一笔账',use:'填入客单价、起订量和分账方式，检查库存风险和回本条件。',source:'kfc-color-collab',section:'不压货'},
  {id:'payment',type:'检查清单',name:'Shopify 收款自查',use:'对照店铺、结算、银行账户的币种，查找影响收款的环节。',source:'shopify-payment-currency-hongkong-guide',section:'自查清单',mode:'list'},
  {id:'handoff',type:'检查清单',name:'Shopify 外包交接',use:'从确认母主题到检查遗留权限，按原文步骤逐项核对。',source:'shopify-theme-audit',section:'基础母主题',mode:'list'},
  {id:'feishu',type:'提示词',name:'用飞书扫码登录内部站',use:'请 AI 陪你逐步配置登录和访问权限。',source:'feishu-login-cloudflare-pages',section:'把这段 Prompt',mode:'pre'},
  {id:'private',type:'提示词',name:'给个人网站加邮箱白名单',use:'准备一个只允许指定邮箱访问的私密子站。',source:'cloudflare-access-private-subsite-guide',section:'交给你的 AI',mode:'pre'},
  ...['每日完成清单','明天的第一行','长任务进度图','每周意义检查'].map((name,i)=>({
    type:'模板' as const, name, id:'focus-'+(i+1),source:'attention-toolkit',section:'模板 '+(i+1),
    use:['下班前花五分钟，记下真正推动长期任务的事。','用一分钟写下明早打开电脑后能立刻做的第一步。','标出任务卡在摸索、想清楚，还是执行阶段。','周末想一想，这周做的事对谁有用？'][i],
  })),
];

// 工具正文从文章提取，改原文即更新。标题改名导致定位失效时，在构建阶段报错。
export async function getTools(posts: Post[]) {
  return Promise.all(resources.flatMap(tool => {
    const post = posts.find(p=>p.slug===tool.source);
    return post ? [extract(tool, post)] : [];
  }));
}
async function extract(tool: Resource, post: Post) {
  const { headings } = await post.render();
  const sections = headings.filter(h=>h.depth===2);
  const i = sections.findIndex(s=>s.text.includes(tool.section));
  const body = post.body.split(/^## /m)[i+1];
  if (i < 0 || !body) throw Error('找不到工具章节 '+tool.id);
  let content: string | undefined;
  if (tool.mode === 'pre') content = body.match(/<pre\b[^>]*>([\s\S]*?)<\/pre>/)?.[1]
    ?.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
  else if (tool.id==='handoff') content = sections.filter(s=>s.text.includes('步：'))
    .map(s=>'□ '+s.text.replace(/^\d+\.\s*/, '')).join('\n');
  else if (tool.mode === 'list') content = body.split('\n').filter(l=>/^\d+\. /.test(l))
    .map(l=>l.replace(/^\d+\. /,'□ ').replaceAll('**','')).join('\n');
  else content = body.match(/^```[^\n]*\n([\s\S]*?)^```/m)?.[1];
  if (!content?.trim()) throw Error('找不到工具内容 '+tool.id);
  return {...tool, content:content.trim(), url:postUrl(post)+'#'+sections[i].slug};
}
