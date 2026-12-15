//"3 hours ago" style dates
export function timeAgo(date) {
  if (!date) return '';
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return 'just now';
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [name, secs] of units) {
    const n = Math.floor(s / secs);
    if (n >= 1) return `${n} ${name}${n > 1 ? 's' : ''} ago`;
  }
  return '';
}

//authorId may be a plain id string or a populated object
export const idOf = (v) => (v && typeof v === 'object' ? v._id || v.id : v);
export const nameOf = (v) => (v && typeof v === 'object' ? v.username || v.name : null);

export const COMMUNITY_NAME_RULE = /^(?=.{3,21}$)[A-Za-z0-9_]+( [A-Za-z0-9_]+)*$/;
export const COMMUNITY_NAME_ERROR = 'Name must be 3-21 characters: letters, numbers, underscores and single spaces between words';
export const cleanCommunityName = (name) => name.trim().replace(/\s+/g, ' ');