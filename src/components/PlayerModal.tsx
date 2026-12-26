import React, { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  ArrowLeft,
  Check,
  Copy,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import type { HistoryEntry, Language, PlayerQueueState, Session } from '../types';
import { translate } from '../i18n';
import {
  buildEpisodeStreamUrl,
  buildLiveStreamUrl,
  buildMovieStreamUrl,
  fetchShortEpg,
  findWorkingLiveUrl,
  probeStream,
  resolvePlaybackUrl,
} from '../services/iptvApi';
import { getAccountKey, loadStreamUa } from '../services/storage';
import { formatClock } from '../utils/formats';

export function PlayerModal({
  lang,
  session,
  queue,
  history,
  onSaveProgress,
  onIndexChange,
  onClose,
}: {
  lang: Language;
  session: Session;
  queue: PlayerQueueState;
  history: Record<string, HistoryEntry>;
  onSaveProgress: (entry: HistoryEntry) => void;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const t = (k: Parameters<typeof translate>[1], repl?: Record<string, string | number>) =>
    translate(lang, k, repl);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const phaseRef = useRef<'direct' | 'proxy' | 'probe' | 'directHttps' | 'done'>('direct');
  const rawUrlRef = useRef<string>('');
  const resumedKeyRef = useRef<string>('');
  const loadTokenRef = useRef<number>(0);

  const [paused, setPaused] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [uiVisible, setUiVisible] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [epgText, setEpgText] = useState('');
  const [seeking, setSeeking] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const isLive = queue.mode === 'live';
  const item = queue.items[queue.index];
  const historyKey = isLive
    ? ''
    : item?.seriesId
      ? `ep:${item.id}`
      : `movie:${item?.id || ''}`;

  const scheduleHideUi = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    setUiVisible(true);
    hideTimerRef.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setUiVisible(false);
      }
    }, 4500);
  }, []);

  const persistCurrent = useCallback(
    (final = false) => {
      if (isLive || !item || !historyKey) return;
      const vid = videoRef.current;
      if (!vid || !Number.isFinite(vid.duration) || vid.duration <= 0) return;
      const pos = final && vid.currentTime < 10 ? 0 : vid.currentTime;
      onSaveProgress({
        key: historyKey,
        id: item.id,
        title: item.seriesName || item.title,
        sub: item.sub,
        seriesId: item.seriesId,
        seriesName: item.seriesName,
        seriesPoster: item.seriesPoster,
        poster: item.seriesPoster || item.poster || '',
        season: item.season,
        episodeNum: item.episodeNum,
        ext: item.ext || 'mp4',
        url: item.url,
        positionSec: pos,
        durationSec: vid.duration,
        updatedAt: Date.now(),
      });
    },
    [isLive, item, historyKey, onSaveProgress]
  );

  const cleanupHls = useCallback(() => {
    if (hlsRef.current) {
      try {
        hlsRef.current.destroy();
      } catch {
        // ignore
      }
      hlsRef.current = null;
    }
  }, []);

  const showDiagnosticError = useCallback(
    async (
      baseMsg: string,
      preset?: { status?: number; contentType?: string; blockedByWaf?: boolean }
    ) => {
      const token = loadTokenRef.current;
      setBuffering(false);

      if (preset?.blockedByWaf || (preset?.status === 403 && /text\/html/i.test(preset.contentType || ''))) {
        const ct = (preset.contentType || 'text/html').split(';')[0];
        setErrorMsg(`${t('playbackError')}. ${t('liveBlockedHint')} [HTTP ${preset.status || 403} · ${ct}]`);
        return;
      }

      if (preset?.status) {
        const ct = (preset.contentType || 'sin tipo').split(';')[0];
        setErrorMsg(`${baseMsg} [HTTP ${preset.status} · ${ct}]`);
        return;
      }

      setErrorMsg(baseMsg);
      const raw = rawUrlRef.current;
      if (!raw) return;
      const p = await probeStream(raw, loadStreamUa(getAccountKey(session)));
      if (token !== loadTokenRef.current) return;
      if (p?.blockedByWaf || (p?.status === 403 && /text\/html/i.test(p?.contentType || ''))) {
        const ct = (p?.contentType || 'text/html').split(';')[0];
        setErrorMsg(`${t('playbackError')}. ${t('liveBlockedHint')} [HTTP ${p?.status || 403} · ${ct}]`);
      } else if (p?.status) {
        const ct = (p.contentType || 'sin tipo').split(';')[0];
        setErrorMsg(`${baseMsg} [HTTP ${p.status} · ${ct}]`);
      }
    },
    [session, t]
  );

  const startSource = useCallback(
    (playUrl: string, liveFlag: boolean, onFatalError: () => void) => {
      const vid = videoRef.current;
      if (!vid) return;
      setBuffering(true);
      setErrorMsg(null);
      cleanupHls();
      vid.pause();
      vid.removeAttribute('src');
      vid.load();

      const isM3u8 = /\.m3u8(\?|$)/i.test(playUrl) || /\/api\/hlsp\?/.test(playUrl);
      const shouldUseHls = (liveFlag || isM3u8) && Hls.isSupported();

      if (shouldUseHls) {
        let networkRecovered = false;
        let mediaRecovered = false;
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
          backBufferLength: 30,
          maxBufferLength: 20,
          manifestLoadingMaxRetry: 1,
          fragLoadingMaxRetry: 2,
        });
        hlsRef.current = hls;
        hls.on(Hls.Events.ERROR, (_ev, data) => {
          if (!data?.fatal) return;
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR && !networkRecovered) {
            // Only retry transient network errors, not explicit 403/404 blocks
            const status = data.response?.code;
            if (!status || (status !== 403 && status !== 404 && status !== 401)) {
              networkRecovered = true;
              hls.startLoad();
              return;
            }
          }
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !mediaRecovered) {
            mediaRecovered = true;
            hls.recoverMediaError();
            return;
          }
          onFatalError();
        });
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          vid.play().catch(() => setUiVisible(true));
        });
        hls.loadSource(playUrl);
        hls.attachMedia(vid);
        return;
      }

      vid.src = playUrl;
      vid.play().catch(() => setUiVisible(true));
    },
    [cleanupHls]
  );

  const runLiveFallback = useCallback(async () => {
    if (!isLive || !item) return;
    const token = loadTokenRef.current;

    if (phaseRef.current === 'direct') {
      phaseRef.current = 'proxy';
      const ua = loadStreamUa(getAccountKey(session));
      const proxied = resolvePlaybackUrl(rawUrlRef.current, true, ua);
      if (proxied !== rawUrlRef.current) {
        startSource(proxied, true, () => {
          void runLiveFallback();
        });
        return;
      }
    }

    if (phaseRef.current === 'proxy') {
      phaseRef.current = 'probe';
      setBuffering(true);
      const result = await findWorkingLiveUrl(session, item.id, rawUrlRef.current);
      if (token !== loadTokenRef.current) return;

      if (result.found) {
        rawUrlRef.current = result.found.url;
        const nextPlay = resolvePlaybackUrl(result.found.url, true, result.found.ua);
        startSource(nextPlay, true, () => {
          if (token !== loadTokenRef.current) return;
          phaseRef.current = 'done';
          void showDiagnosticError(`${t('playbackError')}. ${t('liveHint')}`);
        });
        return;
      }

      // If proxy/server got blocked by WAF (403 text/html), try direct HTTPS from user's own IP
      if (
        result.httpsDirectCandidate &&
        result.httpsDirectCandidate !== rawUrlRef.current &&
        /^https:\/\//i.test(result.httpsDirectCandidate)
      ) {
        phaseRef.current = 'directHttps';
        const fallbackInfo = {
          status: result.lastStatus,
          contentType: result.lastContentType,
          blockedByWaf: result.blockedByWaf,
        };
        startSource(result.httpsDirectCandidate, true, () => {
          if (token !== loadTokenRef.current) return;
          phaseRef.current = 'done';
          void showDiagnosticError(`${t('playbackError')}. ${t('liveHint')}`, fallbackInfo);
        });
        return;
      }

      phaseRef.current = 'done';
      void showDiagnosticError(`${t('playbackError')}. ${t('liveHint')}`, {
        status: result.lastStatus,
        contentType: result.lastContentType,
        blockedByWaf: result.blockedByWaf,
      });
      return;
    }

    phaseRef.current = 'done';
    void showDiagnosticError(`${t('playbackError')}. ${t('liveHint')}`);
  }, [isLive, item, session, startSource, showDiagnosticError, t]);

  // Load stream whenever active item changes or user retries
  useEffect(() => {
    if (!item) return;
    const token = ++loadTokenRef.current;
    resumedKeyRef.current = '';
    setCurrentTime(0);
    setDuration(0);
    setEpgText('');
    setCopiedLink(false);
    scheduleHideUi();

    const ua = loadStreamUa(getAccountKey(session));
    if (isLive) {
      const raw = buildLiveStreamUrl(session, item);
      rawUrlRef.current = raw;
      const isHttpsPage = window.location.protocol === 'https:';
      phaseRef.current = isHttpsPage && /^http:\/\//i.test(raw) ? 'proxy' : 'direct';
      const playUrl = resolvePlaybackUrl(raw, phaseRef.current === 'proxy', ua);
      startSource(playUrl, true, () => {
        if (token !== loadTokenRef.current) return;
        void runLiveFallback();
      });

      let active = true;
      fetchShortEpg(session, item.id).then((epg) => {
        if (!active || token !== loadTokenRef.current || !epg) return;
        setEpgText([epg.title, epg.range].filter(Boolean).join(' · '));
      });
      return () => {
        active = false;
        cleanupHls();
      };
    }

    const raw = item.seriesId
      ? buildEpisodeStreamUrl(session, item)
      : buildMovieStreamUrl(session, item);
    rawUrlRef.current = raw;
    phaseRef.current = 'done';
    const playUrl = resolvePlaybackUrl(raw, true, ua);
    startSource(playUrl, false, () => {
      if (token !== loadTokenRef.current) return;
      const ext = (item.ext || '').toLowerCase();
      const hint = ['mkv', 'avi', 'wmv', 'mov', 'flv'].includes(ext)
        ? t('vodFormatHint', { ext })
        : t('vodGenericHint');
      void showDiagnosticError(`${t('playbackError')}. ${hint}`);
    });

    return () => {
      cleanupHls();
    };
  }, [item?.id, isLive, session, reloadNonce]);

  // Keyboard / TV remote controls (Media Station X)
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const vid = videoRef.current;
      if (ev.key === 'Escape') {
        persistCurrent(true);
        onClose();
        return;
      }
      if (ev.key === ' ' || ev.key === 'MediaPlayPause') {
        ev.preventDefault();
        if (vid) {
          if (vid.paused) vid.play().catch(() => {});
          else vid.pause();
        }
        scheduleHideUi();
        return;
      }
      if (ev.key === 'ArrowRight') {
        if (isLive) {
          if (queue.index < queue.items.length - 1) onIndexChange(queue.index + 1);
        } else if (vid && Number.isFinite(vid.duration)) {
          vid.currentTime = Math.min(vid.duration - 0.5, vid.currentTime + 10);
          scheduleHideUi();
        }
      } else if (ev.key === 'ArrowLeft') {
        if (isLive) {
          if (queue.index > 0) onIndexChange(queue.index - 1);
        } else if (vid) {
          vid.currentTime = Math.max(0, vid.currentTime - 10);
          scheduleHideUi();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isLive, queue.index, queue.items.length, onIndexChange, onClose, persistCurrent, scheduleHideUi]);

  const handleClose = () => {
    persistCurrent(true);
    cleanupHls();
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose();
  };

  const handleStep = (delta: number) => {
    const next = queue.index + delta;
    if (next < 0 || next >= queue.items.length) return;
    persistCurrent(true);
    onIndexChange(next);
  };

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) vid.play().catch(() => {});
    else vid.pause();
    scheduleHideUi();
  };

  const seekBy = (delta: number) => {
    const vid = videoRef.current;
    if (!vid || isLive || !Number.isFinite(vid.duration) || vid.duration <= 0) return;
    vid.currentTime = Math.min(vid.duration - 0.5, Math.max(0, vid.currentTime + delta));
    scheduleHideUi();
  };

  const toggleFullscreen = () => {
    const vid = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    try {
      if (vid?.webkitEnterFullscreen) {
        vid.webkitEnterFullscreen();
      } else if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else {
        document.documentElement.requestFullscreen?.().catch(() => {});
      }
    } catch {
      // ignore unsupported fullscreen on TV WebViews
    }
  };

  const handleCopyStreamLink = async () => {
    const link = rawUrlRef.current;
    if (!link) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
      } else {
        const input = document.createElement('input');
        input.value = link;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!item) return null;

  const progressValue = duration > 0 ? Math.round((currentTime / duration) * 1000) : 0;

  return (
    <div
      className="fixed inset-0 z-[120] bg-black flex items-center justify-center select-none"
      data-remote-scope="modal"
      onMouseMove={scheduleHideUi}
    >
      <video
        ref={videoRef}
        playsInline
        autoPlay
        className="w-full h-full object-contain bg-black"
        onClick={() => {
          setUiVisible((v) => {
            if (!v) scheduleHideUi();
            return !v;
          });
        }}
        onWaiting={() => setBuffering(true)}
        onStalled={() => setBuffering(true)}
        onPlaying={() => {
          setBuffering(false);
          setPaused(false);
          scheduleHideUi();
        }}
        onPlay={() => setPaused(false)}
        onPause={() => {
          setPaused(true);
          setUiVisible(true);
          persistCurrent(false);
        }}
        onLoadedMetadata={(e) => {
          const vid = e.currentTarget;
          if (!isLive && Number.isFinite(vid.duration)) {
            setDuration(vid.duration);
            if (historyKey && resumedKeyRef.current !== historyKey) {
              resumedKeyRef.current = historyKey;
              const saved = history[historyKey];
              if (saved && saved.positionSec > 5 && saved.positionSec < vid.duration - 10) {
                vid.currentTime = saved.positionSec;
              }
            }
          }
        }}
        onTimeUpdate={(e) => {
          if (isLive || seeking) return;
          const vid = e.currentTarget;
          setCurrentTime(vid.currentTime);
          if (Number.isFinite(vid.duration)) setDuration(vid.duration);
          if (Math.floor(vid.currentTime) % 10 === 0 && vid.currentTime > 1) {
            persistCurrent(false);
          }
        }}
        onEnded={() => {
          if (!isLive && queue.index < queue.items.length - 1) {
            handleStep(1);
          } else if (!isLive) {
            handleClose();
          }
        }}
        onError={() => {
          if (isLive) {
            if (!hlsRef.current) void runLiveFallback();
            return;
          }
          const ext = (item.ext || '').toLowerCase();
          const hint = ['mkv', 'avi', 'wmv', 'mov', 'flv'].includes(ext)
            ? t('vodFormatHint', { ext })
            : t('vodGenericHint');
          void showDiagnosticError(`${t('playbackError')}. ${hint}`);
        }}
      />

      {buffering && !errorMsg && (
        <div className="pointer-events-none absolute w-12 h-12 rounded-full border-4 border-white/20 border-t-coral animate-spin" />
      )}

      {/* Controls Overlay */}
      <div
        className={`absolute inset-0 flex flex-col justify-between transition-opacity duration-200 ${
          uiVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        style={{
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 64%, rgba(0,0,0,0.78) 100%)',
        }}
      >
        {/* Top bar */}
        <div className="flex items-center gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <button
            type="button"
            onClick={handleClose}
            aria-label={t('back')}
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-base sm:text-lg font-extrabold text-white truncate">
              {item.seriesName || item.title}
            </div>
            {(epgText || item.sub) && (
              <div className="text-xs text-white/75 truncate">{epgText || item.sub}</div>
            )}
          </div>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Fullscreen"
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0"
          >
            <Maximize className="w-5 h-5" />
          </button>
        </div>

        {/* Center controls */}
        <div className="flex items-center justify-center gap-4 sm:gap-6">
          {queue.items.length > 1 && (
            <button
              type="button"
              onClick={() => handleStep(-1)}
              disabled={queue.index <= 0}
              aria-label="Previous"
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center disabled:opacity-35"
            >
              <SkipBack className="w-6 h-6" />
            </button>
          )}
          {!isLive && (
            <button
              type="button"
              onClick={() => seekBy(-10)}
              aria-label="-10s"
              className="w-13 h-13 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={togglePlay}
            aria-label={t('play')}
            className="w-18 h-18 rounded-full bg-coral text-[#1a0d09] hover:bg-coral-deep hover:text-white flex items-center justify-center shadow-2xl transition-colors"
          >
            {paused ? (
              <Play className="w-8 h-8 fill-current ml-0.5" />
            ) : (
              <Pause className="w-8 h-8 fill-current" />
            )}
          </button>
          {!isLive && (
            <button
              type="button"
              onClick={() => seekBy(10)}
              aria-label="+10s"
              className="w-13 h-13 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
            >
              <RotateCw className="w-5 h-5" />
            </button>
          )}
          {queue.items.length > 1 && (
            <button
              type="button"
              onClick={() => handleStep(1)}
              disabled={queue.index >= queue.items.length - 1}
              aria-label="Next"
              className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center disabled:opacity-35"
            >
              <SkipForward className="w-6 h-6" />
            </button>
          )}
        </div>

        {/* Bottom bar */}
        <div className="px-4 sm:px-6 pb-5 pt-2">
          {!isLive && (
            <input
              type="range"
              min={0}
              max={1000}
              value={progressValue}
              onMouseDown={() => setSeeking(true)}
              onTouchStart={() => setSeeking(true)}
              onChange={(e) => {
                const pct = Number(e.target.value) / 1000;
                if (duration > 0) setCurrentTime(pct * duration);
              }}
              onMouseUp={(e) => {
                const pct = Number((e.target as HTMLInputElement).value) / 1000;
                if (videoRef.current && duration > 0) videoRef.current.currentTime = pct * duration;
                setSeeking(false);
              }}
              onTouchEnd={(e) => {
                const pct = Number((e.target as HTMLInputElement).value) / 1000;
                if (videoRef.current && duration > 0) videoRef.current.currentTime = pct * duration;
                setSeeking(false);
              }}
              className="w-full accent-coral h-2 cursor-pointer"
            />
          )}
          <div className="flex items-center justify-between text-xs font-semibold text-white/85 mt-1.5 tabular-nums">
            {isLive ? (
              <span className="inline-block bg-coral text-[#1a0d09] font-black text-[10px] tracking-wider px-2 py-0.5 rounded">
                {t('liveLabel')}
              </span>
            ) : (
              <>
                <span>{formatClock(currentTime)}</span>
                <span>{formatClock(duration)}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Error overlay */}
      {errorMsg && (
        <div className="absolute inset-0 z-20 bg-[#0B0A14]/95 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center">
            <h3 className="text-xl font-black text-white mb-2">{t('playbackError')}</h3>
            <p className="text-sm text-white/75 leading-relaxed mb-6">{errorMsg}</p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="px-5 py-2.5 rounded-full bg-coral text-[#1a0d09] font-bold text-sm hover:bg-coral-deep hover:text-white transition-colors"
              >
                {t('retry')}
              </button>
              <button
                type="button"
                onClick={handleCopyStreamLink}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white/10 border border-white/20 text-white font-bold text-sm hover:bg-white/20 transition-colors"
              >
                {copiedLink ? <Check className="w-4 h-4 text-teal" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? t('linkCopied') : t('copyLink')}</span>
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2.5 rounded-full border border-white/25 text-white/85 font-bold text-sm hover:bg-white/10 transition-colors"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
