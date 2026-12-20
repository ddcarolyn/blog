import { defineCollection, z } from 'astro:content';
import { CATEGORY_SLUGS } from '../lib/categories';

const posts = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    date: z.date(),
    updated: z.date().optional(),
    // 知识地图允许同一篇文章出现在多个问题下。未指定时按专栏归入。
    topics: z.array(z.string()).optional(),
    question: z.string().optional(),
    research: z.object({
      question: z.string(),
      status: z.enum(['待验证', '跟踪中', '已验证', '已修正', '暂停']).default('待验证'),
      next: z.string().optional(),
      log: z.array(z.object({ date: z.date(), text: z.string(), source: z.string().url().optional() })).min(1),
    }).optional(),
    description: z.string().optional(),
    tags: z.array(z.string()).default([]),
    // 专栏 slug,登记表见 src/lib/categories.ts;写错会在构建时报错
    category: z.enum(CATEGORY_SLUGS).optional(),
    // 可选：自定义封面图路径（放 public/ 下，如 /covers/xxx.webp）。
    // 不填时自动用 /covers/<slug>.svg（构建时按标题生成）。
    cover: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const notes = defineCollection({
  type: 'content',
  schema: z.object({
    date: z.date(), title: z.string(), source: z.string().optional(),
    excerpt: z.string().optional(),
    tags: z.array(z.string()).default([]), draft: z.boolean().default(false),
  }),
});
export const collections = { posts, notes };
