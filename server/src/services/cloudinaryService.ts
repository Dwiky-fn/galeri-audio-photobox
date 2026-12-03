import { cloudinary } from '../config/cloudinary';
import {
  CloudinaryVideoResource,
  GuestVideo,
  SortOrder,
  VideosResponse,
} from '../types/video';
import { MemoryCache } from '../utils/cache';

const FOLDER_NAME = 'audio-guestbook';
const FOLDER_PREFIX = `${FOLDER_NAME}/`;
const MAX_RESULTS = 100;

const listCache = new MemoryCache<VideosResponse>(45);
const singleCache = new MemoryCache<GuestVideo>(45);

function extractGuestId(publicId: string): string {
  if (publicId.startsWith(FOLDER_PREFIX)) {
    return publicId.slice(FOLDER_PREFIX.length);
  }
  const parts = publicId.split('/');
  return parts[parts.length - 1] || publicId;
}

function extractGuestNumber(guestId: string): number | null {
  const match = guestId.match(/(\d+)/);
  if (!match) return null;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function buildPosterUrl(publicId: string): string {
  return cloudinary.url(publicId, {
    resource_type: 'video',
    secure: true,
    format: 'jpg',
    transformation: [{ start_offset: 0, width: 640, crop: 'limit' }],
  });
}

function mapResourceToGuestVideo(resource: CloudinaryVideoResource): GuestVideo {
  const guestId = extractGuestId(resource.public_id);
  return {
    guestId,
    publicId: resource.public_id,
    duration: typeof resource.duration === 'number' ? resource.duration : 0,
    format: resource.format || 'mp4',
    width: typeof resource.width === 'number' ? resource.width : 0,
    height: typeof resource.height === 'number' ? resource.height : 0,
    bytes: typeof resource.bytes === 'number' ? resource.bytes : 0,
    createdAt: resource.created_at,
    videoUrl: resource.secure_url,
    posterUrl: buildPosterUrl(resource.public_id),
  };
}

function sortGuestVideos(items: GuestVideo[], sort: SortOrder): GuestVideo[] {
  const multiplier = sort === 'asc' ? 1 : -1;

  return [...items].sort((a, b) => {
    const numA = extractGuestNumber(a.guestId);
    const numB = extractGuestNumber(b.guestId);

    if (numA !== null && numB !== null && numA !== numB) {
      return (numA - numB) * multiplier;
    }

    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeA !== timeB) {
      return (timeA - timeB) * multiplier;
    }

    return a.guestId.localeCompare(b.guestId) * multiplier;
  });
}

interface CloudinaryListResult {
  resources?: CloudinaryVideoResource[];
  next_cursor?: string;
}

export async function listGuestVideos(options: {
  cursor?: string;
  sort?: SortOrder;
}): Promise<VideosResponse> {
  const sort: SortOrder = options.sort === 'asc' ? 'asc' : 'desc';
  const cursor = options.cursor?.trim() || undefined;
  const cacheKey = `list:${sort}:${cursor ?? 'first'}`;

  const cached = listCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  let result = (await cloudinary.api.resources({
    resource_type: 'video',
    type: 'upload',
    prefix: FOLDER_PREFIX,
    max_results: MAX_RESULTS,
    ...(cursor ? { next_cursor: cursor } : {}),
  })) as CloudinaryListResult;

  // Fallback for Cloudinary accounts using Dynamic Folder Mode
  if (!result.resources || result.resources.length === 0) {
    try {
      const folderResult = (await cloudinary.api.resources_by_asset_folder(
        FOLDER_NAME,
        {
          resource_type: 'video',
          max_results: MAX_RESULTS,
          ...(cursor ? { next_cursor: cursor } : {}),
        },
      )) as CloudinaryListResult;

      if (folderResult.resources && folderResult.resources.length > 0) {
        result = folderResult;
      }
    } catch {
      // Ignore fallback error if account uses Fixed Folder Mode without asset folders
    }
  }

  const mapped = (result.resources ?? []).map(mapResourceToGuestVideo);
  const sorted = sortGuestVideos(mapped, sort);

  const response: VideosResponse = {
    items: sorted,
    nextCursor: result.next_cursor ?? null,
  };

  listCache.set(cacheKey, response);
  return response;
}

export async function getGuestVideoById(guestId: string): Promise<GuestVideo | null> {
  const normalized = guestId.trim();
  const cacheKey = `single:${normalized}`;
  const cached = singleCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const publicId = normalized.startsWith(FOLDER_PREFIX)
    ? normalized
    : `${FOLDER_PREFIX}${normalized}`;

  try {
    const resource = (await cloudinary.api.resource(publicId, {
      resource_type: 'video',
      type: 'upload',
    })) as CloudinaryVideoResource;

    const mapped = mapResourceToGuestVideo(resource);
    singleCache.set(cacheKey, mapped);
    return mapped;
  } catch (err: unknown) {
    const statusCode =
      typeof err === 'object' && err !== null && 'http_code' in err
        ? (err as { http_code?: number }).http_code
        : undefined;

    if (statusCode !== 404) {
      throw err;
    }
  }

  // Fallback: check dynamic folder mode assets
  try {
    const folderResult = (await cloudinary.api.resources_by_asset_folder(
      FOLDER_NAME,
      {
        resource_type: 'video',
        max_results: MAX_RESULTS,
      },
    )) as CloudinaryListResult;

    const match = (folderResult.resources ?? []).find(
      (res) => extractGuestId(res.public_id) === normalized || res.public_id === normalized,
    );

    if (match) {
      const mapped = mapResourceToGuestVideo(match);
      singleCache.set(cacheKey, mapped);
      return mapped;
    }
  } catch {
    // Ignore fallback error
  }

  return null;
}
