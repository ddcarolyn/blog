// @ts-check
import { defineConfig } from 'astro/config';
import { toText } from 'hast-util-to-text';

// 从已渲染的 Markdown 提取可见文字，按二级标题分段，保留原有标题锚点。
/** @type {import('unified').Plugin<[], import('hast').Root>} */
function searchSections() {
  return (tree, file) => {
    const sections = [''];
    for (const node of tree.children) {
      if (node.type === 'element' && node.tagName === 'h2') sections.push('');
      sections[sections.length - 1] += ' ' + toText(node);
    }
    const astro = /** @type {{frontmatter: Record<string, unknown>}} */ (file.data.astro);
    astro.frontmatter.searchSections = sections.map(s => s.replace(/\s+/g, ' ').trim());
  };
}

// https://astro.build/config
export default defineConfig({
  site: 'https://ddcarolyn.com',
  markdown: {
    rehypePlugins: [searchSections],
    shikiConfig: {
      theme: 'github-light',
    },
  },
});
