/**
 * Mengubah guestId seperti "guest_001" menjadi "Guest 001".
 */
export function formatGuestLabel(guestId: string): string {
  const cleaned = guestId.replace(/[_-]+/g, ' ').trim();
  if (!cleaned) return 'Guest';

  return cleaned.replace(/\b[a-z]/g, (char) => char.toUpperCase());
}

/**
 * Mengubah durasi detik menjadi format mm:ss.
 */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '00:00';
  }
  const totalSeconds = Math.round(seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Memformat tanggal ISO menjadi format tanggal & waktu Indonesia yang ringkas.
 */
export function formatRecordedDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Memformat ukuran file dalam byte ke KB / MB.
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '-';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) {
    return `${mb.toFixed(1)} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}
