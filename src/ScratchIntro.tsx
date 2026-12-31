import { useEffect, useRef, useState } from 'react';
import { assetUrl } from './asset';

export default function ScratchIntro({
  onComplete,
  onStart,
  onNearEnd,
  started = false,
}: {
  onComplete?: () => void;
  onStart?: () => void;
  onNearEnd?: () => void;
  started?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const doneRef = useRef(false);
  const nearEndFiredRef = useRef(false);
  const [playing, setPlaying] = useState(false);

  function notifyNearEnd() {
    if (nearEndFiredRef.current) return;
    nearEndFiredRef.current = true;
    onNearEnd?.();
  }

  function finish() {
    if (doneRef.current) return;
    doneRef.current = true;
    notifyNearEnd();
    onComplete?.();
  }

  function handleTimeUpdate(e: React.SyntheticEvent<HTMLVideoElement>) {
    const video = e.currentTarget;
    if (!video.duration) return;
    const remaining = video.duration - video.currentTime;
    if (!nearEndFiredRef.current && (video.currentTime / video.duration >= 0.65 || remaining <= 5)) {
      notifyNearEnd();
    }
    // Start seamless opacity crossfade slightly before the final frame so there is zero cut/jerk
    if (!doneRef.current && remaining <= 0.55) {
      finish();
    }
  }

  function startVideo() {
    if (playing || doneRef.current) return;
    const video = videoRef.current;
    onStart?.();
    if (!video) {
      finish();
      return;
    }
    setPlaying(true);
    video.currentTime = 0;

    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        video.muted = true;
        video.play().catch(finish);
      });
    }
  }

  useEffect(() => {
    if (started && !playing && !doneRef.current) {
      startVideo();
    }
  }, [started, playing]);

  useEffect(() => {
    const video = videoRef.current;
    return () => {
      if (video) {
        video.pause();
      }
    };
  }, []);

  return (
    <div
      className="scratch-intro"
      aria-label={playing ? 'Intro video playing' : 'Tap to play intro video'}
      onClick={startVideo}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: '#000',
        overflow: 'hidden',
        cursor: playing ? 'default' : 'pointer',
      }}
    >
      <video
        ref={videoRef}
        poster={assetUrl('images/intro-poster.webp')}
        playsInline
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onEnded={finish}
        onError={finish}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          display: 'block',
          transform: 'translateZ(0)',
        }}
      >
        <source src={assetUrl('videos/intro-video.webm')} type="video/webm" />
        <source src={assetUrl('videos/intro-video.mp4')} type="video/mp4" />
      </video>

      {!playing && (
        <>
          <p
            style={{
              position: 'absolute',
              top: 'max(68px, 10%)',
              left: '8%',
              right: '2%',
              margin: 0,
              zIndex: 49,
              pointerEvents: 'none',
              fontFamily: '"Great Vibes", "Baskervville", Georgia, cursive',
              fontWeight: 400,
              fontSize: 'clamp(36px, 11.2cqw, 56px)',
              lineHeight: 1.15,
              letterSpacing: '0.02em',
              background:
                'linear-gradient(110deg, #cf8e1e 0%, #f9cc5f 24%, #fffbe2 46%, #ffe38b 60%, #d99520 82%, #fff3bf 100%)',
              backgroundSize: '240% 100%',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              filter: 'drop-shadow(0 2px 8px rgba(0, 0, 0, 0.85))',
              animation: 'hpGoldShine 3.6s linear infinite',
              textAlign: 'center',
            }}
          >
            A new chapter
          </p>
          <div className="fireworks-tap-overlay">
            <button
              type="button"
              className="fireworks-tap-pill"
              onClick={e => {
                e.stopPropagation();
                startVideo();
              }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M8 5.14v14l11-7-11-7Z" />
              </svg>
              <span>Tap to Begin</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
