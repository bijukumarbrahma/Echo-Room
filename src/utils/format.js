export function formatTimestamp(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatCountdown(remainingMs) {
  if (remainingMs <= 0) return '00:00';
  const totalSeconds = Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function formatRelativeExpiry(expiresAt, now = Date.now()) {
  const diff = expiresAt - now;
  if (diff <= 0) return 'Expired';
  const totalSeconds = Math.ceil(diff / 1000);
  if (totalSeconds < 60) return `${totalSeconds}s left`;
  const minutes = Math.ceil(totalSeconds / 60);
  if (minutes < 60) return `${minutes}m left`;
  const hours = Math.round(minutes / 60);
  return `${hours}h left`;
}

export function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function buildInviteUrl(roomId) {
  if (typeof window === 'undefined') {
    return `/join/${roomId}`;
  }
  return `${window.location.origin}/join/${roomId}`;
}

export function extractRoomId(rawInput = '') {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  // Match full invitation URLs like https://domain/join/echo-xxxx-xxxx or /room/echo-xxxx-xxxx
  const pathMatch = trimmed.match(/\/(?:join|room)\/([a-zA-Z0-9_-]+)/i);
  if (pathMatch && pathMatch[1]) {
    return pathMatch[1].toLowerCase();
  }

  return trimmed.toLowerCase().replace(/[^a-z0-9-]/g, '');
}

export async function copyTextToClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
