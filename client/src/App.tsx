import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  Film,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { VideoCard } from './components/VideoCard';
import { VideoCardSkeleton } from './components/VideoCardSkeleton';
import { VideoModal } from './components/VideoModal';
import { fetchGuestVideoById, fetchGuestVideos } from './services/api';
import { GuestVideo, SortOrder } from './types/video';
import { formatGuestLabel } from './utils/format';

const AUTO_REFRESH_INTERVAL_MS = 60_000;

export function App() {
  const [videos, setVideos] = useState<GuestVideo[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [sort, setSort] = useState<SortOrder>('desc');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [deepLinkVideo, setDeepLinkVideo] = useState<GuestVideo | null>(null);

  const loadInitialVideos = useCallback(
    async (options?: { silent?: boolean; signal?: AbortSignal }) => {
      const silent = options?.silent ?? false;
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const data = await fetchGuestVideos({ sort, signal: options?.signal });
        setVideos(data.items);
        setNextCursor(data.nextCursor);
        setLastUpdated(new Date());
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal memuat daftar video tamu.';
        setError(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [sort],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadInitialVideos({ signal: controller.signal });
    return () => controller.abort();
  }, [loadInitialVideos]);

  // Auto-refresh every 60 seconds
  useEffect(() => {
    const timer = window.setInterval(() => {
      loadInitialVideos({ silent: true });
    }, AUTO_REFRESH_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [loadInitialVideos]);

  // Optional deep link support via ?guest=guest_001
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const guestParam = params.get('guest')?.trim();
    if (!guestParam) return;

    const existingIdx = videos.findIndex((v) => v.guestId === guestParam);
    if (existingIdx !== -1) {
      setSelectedIndex(existingIdx);
      return;
    }

    if (!loading && videos.length > 0) {
      const controller = new AbortController();
      fetchGuestVideoById(guestParam, controller.signal)
        .then((video) => setDeepLinkVideo(video))
        .catch(() => {
          // Ignore invalid deep link
        });
      return () => controller.abort();
    }
  }, [loading, videos]);

  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError(null);

    try {
      const data = await fetchGuestVideos({ cursor: nextCursor, sort });
      setVideos((prev) => {
        const seen = new Set(prev.map((item) => item.publicId));
        const incoming = data.items.filter((item) => !seen.has(item.publicId));
        return [...prev, ...incoming];
      });
      setNextCursor(data.nextCursor);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal memuat video berikutnya.';
      setError(message);
    } finally {
      setLoadingMore(false);
    }
  };

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return videos;

    return videos.filter((video) => {
      const label = formatGuestLabel(video.guestId).toLowerCase();
      return (
        video.guestId.toLowerCase().includes(q) ||
        label.includes(q) ||
        video.publicId.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, videos]);

  const activeModalVideo =
    deepLinkVideo ??
    (selectedIndex !== null && filteredVideos[selectedIndex]
      ? filteredVideos[selectedIndex]
      : null);

  const handleCloseModal = () => {
    setSelectedIndex(null);
    setDeepLinkVideo(null);
  };

  const toggleSort = () => {
    setSelectedIndex(null);
    setSort((prev) => (prev === 'desc' ? 'asc' : 'desc'));
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF8F5]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
                Audio Guestbook
              </p>
              <h1 className="font-serif text-3xl tracking-tight text-stone-900 sm:text-4xl">
                Galeri Pesan Tamu
              </h1>
            </div>

            <div className="flex items-center gap-2.5">
              {lastUpdated && (
                <span className="hidden text-xs text-stone-500 sm:inline">
                  Diperbarui{' '}
                  {lastUpdated.toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}

              <button
                type="button"
                onClick={() => loadInitialVideos({ silent: true })}
                disabled={loading || refreshing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 shadow-sm transition-colors hover:bg-stone-50 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                />
                Segarkan
              </button>
            </div>
          </div>

          {/* Filter & Sort Bar */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedIndex(null);
                }}
                placeholder="Cari Guest ID (mis. 001 atau guest_001)..."
                className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-10 pr-9 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-200"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-stone-400 hover:text-stone-700"
                  aria-label="Hapus pencarian"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className="text-xs font-medium text-stone-500">
                {loading
                  ? 'Memuat...'
                  : `${filteredVideos.length} video ditampilkan`}
              </span>

              <button
                type="button"
                onClick={toggleSort}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 shadow-sm transition-colors hover:bg-stone-50"
              >
                <ArrowDownUp className="h-3.5 w-3.5 text-amber-700" />
                Urutan: {sort === 'desc' ? 'Terbaru' : 'Terlama'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Error State */}
        {error && !loading && (
          <div className="mb-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50/80 p-5 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-3 text-red-800">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
              <p className="text-sm font-medium">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => loadInitialVideos()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba lagi
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <VideoCardSkeleton key={idx} />
            ))}
          </div>
        ) : filteredVideos.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-stone-300 bg-white/70 px-6 py-20 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <Film className="h-7 w-7" />
            </div>
            <h2 className="text-lg font-semibold text-stone-900">
              {searchQuery
                ? 'Video tamu tidak ditemukan'
                : 'Belum ada video tamu'}
            </h2>
            <p className="mt-1 max-w-md text-sm text-stone-500">
              {searchQuery
                ? `Tidak ada video yang cocok dengan "${searchQuery}". Coba kata kunci lain.`
                : 'Video yang direkam dari perangkat Audio Guestbook akan otomatis muncul di sini.'}
            </p>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Reset pencarian
              </button>
            )}
          </div>
        ) : (
          /* Gallery Grid */
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredVideos.map((video, index) => (
                <VideoCard
                  key={video.publicId}
                  video={video}
                  onSelect={() => {
                    setDeepLinkVideo(null);
                    setSelectedIndex(index);
                  }}
                />
              ))}
            </div>

            {/* Load More Button */}
            {nextCursor && (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-6 py-2.5 text-sm font-medium text-stone-800 shadow-sm transition-colors hover:bg-stone-50 disabled:opacity-60"
                >
                  {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loadingMore ? 'Memuat...' : 'Muat lebih banyak'}
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Modal Player */}
      {activeModalVideo && (
        <VideoModal
          video={activeModalVideo}
          hasPrev={!deepLinkVideo && selectedIndex !== null && selectedIndex > 0}
          hasNext={
            !deepLinkVideo &&
            selectedIndex !== null &&
            selectedIndex < filteredVideos.length - 1
          }
          onPrev={() =>
            setSelectedIndex((prev) =>
              prev !== null && prev > 0 ? prev - 1 : prev,
            )
          }
          onNext={() =>
            setSelectedIndex((prev) =>
              prev !== null && prev < filteredVideos.length - 1
                ? prev + 1
                : prev,
            )
          }
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}

export default App;
