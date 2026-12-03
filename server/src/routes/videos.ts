import { Router, Request, Response, NextFunction } from 'express';
import { getGuestVideoById, listGuestVideos } from '../services/cloudinaryService';
import { SortOrder } from '../types/video';

const router = Router();

const SAFE_GUEST_ID_REGEX = /^[a-zA-Z0-9_-]{1,100}$/;

function getSafeErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null && 'http_code' in err) {
    const code = Number((err as { http_code?: number }).http_code);
    if (code >= 400 && code < 600) {
      return code === 401 || code === 403 ? 502 : code;
    }
  }
  return 500;
}

router.get('/videos', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
    const rawSort = typeof req.query.sort === 'string' ? req.query.sort.toLowerCase() : 'desc';
    const sort: SortOrder = rawSort === 'asc' ? 'asc' : 'desc';

    const data = await listGuestVideos({ cursor, sort });
    res.setHeader('Cache-Control', 'public, max-age=30');
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/videos/:guestId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const guestId = String(req.params.guestId || '');
    if (!SAFE_GUEST_ID_REGEX.test(guestId)) {
      res.status(400).json({ error: 'Format guest ID tidak valid.' });
      return;
    }

    const video = await getGuestVideoById(guestId);
    if (!video) {
      res.status(404).json({ error: 'Video tamu tidak ditemukan.' });
      return;
    }

    res.setHeader('Cache-Control', 'public, max-age=30');
    res.json(video);
  } catch (err) {
    next(err);
  }
});

export function videoErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const status = getSafeErrorStatus(err);
  const message =
    status === 420 || status === 429
      ? 'Batas permintaan ke layanan media tercapai. Silakan coba lagi sebentar.'
      : status === 502
        ? 'Gagal terhubung ke layanan media. Periksa konfigurasi server.'
        : 'Terjadi kesalahan saat mengambil daftar video tamu.';

  // Log only safe metadata, never credentials or raw error objects that may contain headers
  console.error(`[API Error] status=${status}`);
  res.status(status).json({ error: message });
}

export default router;
