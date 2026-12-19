export const BLOG_CATEGORIES = [
  'Technology',
  'Business',
  'CRM',
  'Marketing',
  'Lifestyle',
  'General',
];

export const TITLE_MAX_LENGTH = 120;

export function slugify(value) {
  return (value || '')
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getTextStats(text) {
  const raw = text || '';
  const words = raw.trim() ? raw.trim().split(/\s+/).filter(Boolean).length : 0;
  const characters = raw.length;
  const readTimeMinutes = Math.max(1, Math.ceil(words / 200));
  return { words, characters, readTimeMinutes };
}

export function stripMarkdown(text) {
  return (text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/[*_~>-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
