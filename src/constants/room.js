export const ROOM_EXPIRATION_OPTIONS = [
  { value: 15, label: '15 minutes', shortLabel: '15m' },
  { value: 60, label: '1 hour', shortLabel: '1h' },
  { value: 360, label: '6 hours', shortLabel: '6h' },
  { value: 1440, label: '24 hours', shortLabel: '24h' },
];

export const PARTICIPANT_LIMIT_OPTIONS = [
  { value: 2, label: '2 participants' },
  { value: 5, label: '5 participants' },
  { value: 10, label: '10 participants' },
  { value: 25, label: '25 participants' },
  { value: 50, label: '50 participants' },
];

export const MESSAGE_EXPIRATION_OPTIONS = [
  { value: 0, label: 'Match room lifetime', shortLabel: 'Room lifetime' },
  { value: 1, label: '1 minute', shortLabel: '1m' },
  { value: 5, label: '5 minutes', shortLabel: '5m' },
  { value: 60, label: '1 hour', shortLabel: '1h' },
  { value: 360, label: '6 hours', shortLabel: '6h' },
];

export const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB client-side preview limit

export const ALIAS_ADJECTIVES = [
  'Quiet',
  'Misty',
  'Silver',
  'Velvet',
  'Hollow',
  'Subtle',
  'Distant',
  'Silent',
  'Calm',
  'Cipher',
  'Lucid',
  'Drift',
  'Amber',
  'Slate',
  'Echo',
  'Paper',
];

export const ALIAS_NOUNS = [
  'Fox',
  'Harbor',
  'Signal',
  'Pine',
  'Lantern',
  'Wren',
  'Kestrel',
  'Cedar',
  'Reed',
  'Prism',
  'Sparrow',
  'Fjord',
  'Loom',
  'Moth',
  'Beacon',
  'Pebble',
];

export const QUICK_EMOJIS = [
  '👋', '👍', '👏', '🙏', '🔥', '✨', '💡', '✅',
  '😄', '😅', '🤔', '👀', '🎯', '🚀', '🔒', '⏳',
  '📌', '📝', '💬', '🎧', '☕', '🌙', '⚡', '🤝',
];

export const SAMPLE_ROOM_ID = 'echo-7x4m-k9p2';

export const STORAGE_KEYS = {
  rooms: 'echoroom.rooms.v1',
  session: 'echoroom.session.v1',
};
