export type SortOrder = 'asc' | 'desc';

export interface GuestVideo {
  guestId: string;
  publicId: string;
  duration: number;
  format: string;
  width: number;
  height: number;
  bytes: number;
  createdAt: string;
  videoUrl: string;
  posterUrl: string;
}

export interface VideosResponse {
  items: GuestVideo[];
  nextCursor: string | null;
}

export interface ApiErrorResponse {
  error: string;
}
