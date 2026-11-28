// Shared by the server (draft previews in the project response) and the browser
export const isDay = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + 'T00:00:00Z'))
  && new Date(v + 'T00:00:00Z').toISOString().startsWith(v); // rejects 2026-02-31

// Plain-text preview of a Tiptap JSON doc
export const preview = (body, size = 140) => {
  const out = [];
  const walk = n => { if (n.text) out.push(n.text); n.content?.forEach(walk); if (n.type !== 'text') out.push(' '); };
  try { walk(JSON.parse(body)); } catch {}
  return out.join('').replace(/\s+/g, ' ').trim().slice(0, size) || 'Empty draft';
};
