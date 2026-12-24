export const meta = {
  id: 'example.archive-org',
  name: 'Archive.org 影库',
  version: '1.0.0',
  protocol: 1,
  settings: [{ key: 'limit', type: 'number', label: '每次取几条', default: 24 }],
};

const API = 'https://archive.org';
// 宿主 QuickJS 运行时不保证有 URLSearchParams／AbortSignal 这类网页全局，参数只能自己拼；超时交给宿主的 timeoutMs。
const FETCH_TIMEOUT_MS = 15000; // 来由：2026-12-24 实测 archive.org 单页 100 条最慢 3.33 秒，取四倍余量作上限

// 检索接口要重复的 fl[] 参数，宿主 query 只收单值，只能拼在地址里。
const searchUrl = (q, start, rows) =>
  `${API}/advancedsearch.php?q=${encodeURIComponent(q)}` +
  '&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=year&fl%5B%5D=description' +
  `&start=${start}&rows=${rows}&output=json`;

const textOf = (v) => (typeof v === 'string' ? v : Array.isArray(v) ? String(v[0] ?? '') : '');

export default hg => {
  const rowsOf = () => {
    const n = Number(hg.settings.get('limit'));
    return Number.isFinite(n) && n > 0 ? Math.min(n, 100) : 24; // 上限 100 的来由：2026-12-24 实测一页 100 条 3.33 秒，再大响应时间不划算
  };
  const toItem = (doc) => ({
    id: doc.identifier,
    title: doc.title || doc.identifier,
    type: 'short',
    year: Number(doc.year) || undefined,
    description: textOf(doc.description).slice(0, 200) || undefined,
  });
  const respOf = (r) => (r.data && r.data.response) || {};

  return {
    home: {
      async getSections({ cursor, limit } = {}) {
        const rows = limit || rowsOf();
        const r = await hg.http.fetch({
          url: searchUrl('mediatype:movies AND collection:feature_films', cursor || '0', rows),
          responseType: 'json',
          timeoutMs: FETCH_TIMEOUT_MS,
        });
        if (!r.ok) throw new hg.PluginError('UPSTREAM_ERROR', '来源暂时不可用');
        return {
          items: [{ id: 'featured', title: '档案馆藏影片', layout: 'row', items: (respOf(r).docs || []).map(toItem) }],
          next: null,
        };
      },
    },
    search: {
      async search({ query, cursor, limit } = {}) {
        const rows = limit || rowsOf();
        const start = Number(cursor || 0);
        const r = await hg.http.fetch({
          url: searchUrl(`mediatype:movies AND (${query})`, start, rows),
          responseType: 'json',
          timeoutMs: FETCH_TIMEOUT_MS,
        });
        if (!r.ok) throw new hg.PluginError('UPSTREAM_ERROR', '来源暂时不可用');
        const resp = respOf(r);
        return {
          items: (resp.docs || []).map(toItem),
          next: start + rows < (resp.numFound || 0) ? String(start + rows) : null,
        };
      },
    },
    media: {
      async getDetail({ id }) {
        const r = await hg.http.fetch({
          url: `${API}/metadata/${encodeURIComponent(id)}`,
          responseType: 'json',
          timeoutMs: FETCH_TIMEOUT_MS,
        });
        if (!r.ok || !r.data) throw new hg.PluginError('NOT_FOUND', '内容不存在');
        const md = r.data;
        const mdMeta = md.metadata || {};
        const vids = (md.files || []).filter((f) => /\.(mp4|ogv|webm)$/i.test(f.name || ''));
        if (!vids.length) throw new hg.PluginError('NOT_FOUND', '该条目没有可播的视频文件');
        return {
          id,
          title: textOf(mdMeta.title) || id,
          type: 'short',
          year: Number(mdMeta.year) || undefined,
          description: textOf(mdMeta.description).slice(0, 300) || undefined,
          playlists: [{
            id: 'main',
            label: '影片文件',
            kind: 'main',
            episodes: vids.slice(0, 10).map((f, i) => ({ id: `${id}::${f.name}`, index: i + 1, label: f.format || f.name })),
          }],
        };
      },
      async resolvePlayback({ episodeId }) {
        const cut = String(episodeId).indexOf('::');
        if (cut < 0) throw new hg.PluginError('INVALID_ARGUMENT', '分集编号不完整');
        const id = String(episodeId).slice(0, cut);
        const name = String(episodeId).slice(cut + 2);
        return { streams: [{ url: `${API}/download/${encodeURIComponent(id)}/${encodeURIComponent(name)}`, format: 'progressive' }] };
      },
    },
  };
};