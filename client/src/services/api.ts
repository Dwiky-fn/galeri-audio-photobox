import { ApiErrorResponse, GuestVideo, SortOrder, VideosResponse } from '../types/video';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '';

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as Partial<ApiErrorResponse>;
    if (data && typeof data.error === 'string' && data.error.trim()) {
      return data.error;
    }
  } catch {
    // Ignore JSON parse errors
  }
  return `Gagal memuat data (status ${response.status}).`;
}

export async function fetchGuestVideos(params: {
  cursor?: string | null;
  sort?: SortOrder;
  signal?: AbortSignal;
}): Promise<VideosResponse> {
  const search = new URLSearchParams();
  if (params.cursor) {
    search.set('cursor', params.cursor);
  }
  if (params.sort) {
    search.set('sort', params.sort);
  }

  const queryString = search.toString();
  const url = `${API_BASE}/api/videos${queryString ? `?${queryString}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    signal: params.signal,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as VideosResponse;
}

export async function fetchGuestVideoById(
  guestId: string,
  signal?: AbortSignal,
): Promise<GuestVideo> {
  const url = `${API_BASE}/api/videos/${encodeURIComponent(guestId)}`;
  const response = await fetch(url, {
    method: 'GET',
    signal,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as GuestVideo;
}
