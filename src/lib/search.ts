type SearchPost = {
  title: string; date: string; category: string; description: string; url: string;
  tags: string[]; sections: { text: string; id: string }[];
};

function match(post: SearchPost, terms: string[]) {
  const title = post.title.toLowerCase();
  const tags = [post.category, ...post.tags].join(' ').toLowerCase();
  const description = post.description.toLowerCase();
  const sections = post.sections.map(s => s.text.toLowerCase());
  let score = 0;
  for (const word of terms) {
    if (title.includes(word)) score += 10;
    else if (tags.includes(word)) score += 6;
    else if (description.includes(word)) score += 4;
    else if (sections.some(s => s.includes(word))) score++;
    else return null;
  }
  let best = 0, index = 0;
  sections.forEach((text, i) => {
    const hits = terms.filter(word => text.includes(word)).length * 2 +
      Number(terms.some(word => post.sections[i].id.toLowerCase().includes(word)));
    if (hits > best) { best = hits; index = i; }
  });
  const section = post.sections[index];
  const text = best ? section.text : post.description;
  const first = Math.min(...terms.map(t => text.toLowerCase().indexOf(t)).filter(n => n >= 0));
  const start = Number.isFinite(first) ? Math.max(0, first - 32) : 0;
  const snippet = (start ? '…' : '') + text.slice(start, start + 108) + (text.length > start + 108 ? '…' : '');
  const jump = best && section.id && !terms.every(t => title.includes(t));
  return { post, score, snippet, url: post.url + (jump ? '#' + section.id : '') };
}

// 高亮只创建文本节点，搜索词和正文都不当成 HTML。
function highlight(parent: HTMLElement, text: string, words: string[]) {
  const lower = text.toLowerCase();
  let offset = 0;
  while (offset < text.length) {
    let next = text.length, size = 0;
    for (const word of words) {
      const i = lower.indexOf(word, offset);
      if (i >= 0 && i < next) { next = i; size = word.length; }
    }
    parent.append(text.slice(offset, next));
    if (!size) break;
    const mark = document.createElement('mark');
    mark.textContent = text.slice(next, next + size);
    parent.append(mark);
    offset = next + size;
  }
}

export function setupSearch() {
  const dialog = document.querySelector<HTMLDialogElement>('#post-search')!;
  const input = dialog.querySelector('input')!;
  const list = dialog.querySelector<HTMLElement>('.matches')!;
  const status = dialog.querySelector<HTMLElement>('.status')!;
  const hints = dialog.querySelector<HTMLElement>('.suggestions')!;
  let data: SearchPost[] | undefined;
  let loading = false;

  function render() {
    if (!data) return;
    let words = [...new Set(input.value.trim().toLowerCase().split(/\s+/).filter(Boolean))];
    const find = (terms: string[]) => data!.map(post => match(post, terms))
      .filter((hit): hit is NonNullable<typeof hit> => !!hit)
      .sort((a, b) => b.score - a.score);
    let hits = find(words);
    // 中文常把两个词连着输入。先找整句，找不到再试两段同时命中，如「香港收款」。
    const query = words[0];
    if (!hits.length && words.length === 1 && query.length <= 16 && /[\u3400-\u9fff]/.test(query)) {
      for (let i = 2; i <= query.length - 2; i++) {
        if (/[a-z0-9]{2}/.test(query.slice(i - 1, i + 1))) continue;
        const parts = [query.slice(0, i), query.slice(i)];
        const found = find(parts);
        if (found.length && (!hits.length || found[0].score > hits[0].score)) {
          words = parts;
          hits = found;
        }
      }
    }
    list.replaceChildren();
    hints.hidden = words.length > 0 && hits.length > 0;
    const split = words.length === 2 && query === words.join('');
    status.textContent = !words.length ? '近期文章' : hits.length
      ? `找到 ${hits.length} 篇文章${split ? ' · 同时包含「' + words.join('」和「') + '」' : ''}`
      : '没有找到相关文章，试试更短的词。';
    for (const hit of words.length ? hits : hits.slice(0, 4)) {
      const a = document.createElement('a');
      a.href = hit.url;
      const meta = document.createElement('small');
      meta.textContent = [hit.post.category, hit.post.date].filter(Boolean).join(' · ');
      const title = document.createElement('strong');
      highlight(title, hit.post.title, words);
      a.append(meta, title);
      if (words.length && hit.snippet) {
        const copy = document.createElement('p');
        highlight(copy, hit.snippet, words);
        a.append(copy);
      }
      list.append(a);
    }
    dialog.querySelector('.results')!.scrollTop = 0;
  }

  async function openSearch() {
    if (!dialog.open) dialog.showModal();
    input.focus();
    input.select();
    if (data || loading) return;
    loading = true;
    status.textContent = '正在加载文章…';
    try {
      const response = await fetch('/search-index.json');
      if (!response.ok) throw new Error('Search unavailable');
      data = await response.json();
      render();
    } catch {
      status.textContent = '加载失败，请重新打开搜索，或查看';
      const archive = document.createElement('a');
      archive.href = '/archive/';
      archive.textContent = '文章归档';
      status.append(archive);
    } finally {
      loading = false;
    }
  }

  document.querySelector('.search-trigger')!.addEventListener('click', openSearch);
  dialog.querySelector('.close')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target === dialog || (e.target as Element).closest('a')) dialog.close();
  });
  hints.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
    input.value = btn.textContent ?? '';
    input.focus();
    render();
  }));
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
  });
  input.addEventListener('input', render);
  dialog.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      dialog.close();
      return;
    }
    if (e.key === 'Enter' && e.target === input) list.querySelector('a')?.click();
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const links = Array.from(list.querySelectorAll('a'));
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    e.preventDefault();
    if (e.key === 'ArrowDown') links[Math.min(index + 1, links.length - 1)]?.focus();
    else if (index > 0) links[index - 1].focus();
    else input.focus();
  });
}
