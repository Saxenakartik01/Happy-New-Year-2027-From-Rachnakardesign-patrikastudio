import { useEffect, useRef, useState } from 'react';

export default function ScratchIntro({
  onComplete,
  onStart,
  started = false,
}: {
  onComplete?: () => void;
  onStart?: () => void;
  started?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const doneRef = useRef(false);
  const [playing, setPlaying] = useState(false);

  function finish() {
    if (doneRef.current) return;
    doneRef.current = true;
    onComplete?.();
  }

  function startVideo() {
    if (playing || doneRef.current) return;
    const vid = videoRef.current;
    onStart?.();
    if (!vid) {
      finish();
      return;
    }
    setPlaying(true);
    vid.currentTime = 0;
    const p = vid.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        vid.muted = true;
        vid.play().catch(finish);
      });
    }
  }

  useEffect(() => {
    if (started && !playing && !doneRef.current) {
      startVideo();
    }
  }, [started, playing]);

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
        src="/videos/intro-video.mp4"
        playsInline
        preload="auto"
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
        }}
      />

      {!playing && (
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
            <span>Tap to Play</span>
          </button>
        </div>
      )}
    </div>
  );
}
