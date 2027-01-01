'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { AlertIcon, ExpandIcon, MutedIcon, PauseBarsIcon, PlayIcon, VolumeIcon } from '../../internal/icons';
import './Video.css';

export interface VideoChapter {
  /** Where it starts, in seconds. */
  at: number;
  title: string;
}

export interface VideoProps {
  src: string;
  /** WebVTT captions. Shown by default: recordings of agents are mostly read, not heard. */
  captions?: { src: string; label?: string; lang?: string };
  poster?: string;
  /** Names the player, such as "Run 41 recording". */
  label: string;
  caption?: ReactNode;
  /** Parts of the video. They cut the timeline into pieces, and their names show while you look for a place in it. */
  chapters?: VideoChapter[];
  /** The speeds its button goes through. Default 1, 1.5 and 2. One alone hides the button. */
  speeds?: number[];
  /** Width by height, such as "16 / 9", the default. */
  ratio?: string;
  /** Said in place of the picture when the file can't be played. */
  errorMessage?: ReactNode;
  className?: string;
}

const time = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
const REST = 2200;

/**
 * A video with its own controls: play, a timeline with chapters, speed, captions, sound and full screen. It never plays by
 * itself, starts muted, and shows captions when they exist. The controls step aside while it plays and nobody moves.
 */
export function Video({ src, captions, poster, label, caption, chapters = [], speeds = [1, 1.5, 2], ratio, errorMessage = "This video can't be played.", className }: VideoProps) {
  const video = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [muted, setMuted] = useState(true);
  const [cc, setCc] = useState(!!captions);
  const [words, setWords] = useState('');
  const [now, setNow] = useState(0);
  const [length, setLength] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [speed, setSpeed] = useState(speeds[0] ?? 1);
  const [quiet, setQuiet] = useState(false);
  const [failed, setFailed] = useState(false);
  /** Where on the timeline the pointer is, from 0 to 1. */
  const [aim, setAim] = useState<number>();

  // The browser would write the captions behind the controls. So it only tells which words are due, and they are shown here.
  useEffect(() => {
    const v = video.current;
    const track = v?.textTracks?.[0];
    if (!v || !track?.addEventListener) return;
    track.mode = 'hidden';
    const say = () => setWords([...(track.activeCues ?? [])].map((cue) => (cue as VTTCue).text.replace(/<[^>]*>/g, '')).join('\n'));
    // An iPhone shows the video alone on the whole screen, and there the browser has to.
    const alone = () => (track.mode = 'showing');
    const back = () => (track.mode = 'hidden');
    track.addEventListener('cuechange', say);
    v.addEventListener('webkitbeginfullscreen', alone);
    v.addEventListener('webkitendfullscreen', back);
    return () => {
      track.removeEventListener('cuechange', say);
      v.removeEventListener('webkitbeginfullscreen', alone);
      v.removeEventListener('webkitendfullscreen', back);
    };
  }, [captions?.src]);
  useEffect(() => {
    if (video.current) video.current.playbackRate = speed;
  }, [speed, src]);
  useEffect(() => setFailed(false), [src]);
  // React sets `muted` only once, and never as the attribute.
  useEffect(() => {
    if (video.current) video.current.muted = muted;
  }, [muted]);

  // The video tells its time four times a second. The line moves with every frame.
  useEffect(() => {
    if (!playing) return;
    let id = requestAnimationFrame(function step() {
      const v = video.current;
      if (v?.duration) line.current?.style.setProperty('--cr-video-at', String(v.currentTime / v.duration));
      id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [playing]);
  useEffect(() => () => window.clearTimeout(rest.current), []);

  const stir = () => {
    setQuiet(false);
    window.clearTimeout(rest.current);
    rest.current = window.setTimeout(() => setQuiet(true), REST);
  };

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    stir();
    // The browser may refuse, as for a file it can't read. The button then stays as it is.
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  const seek = (to: number) => {
    const v = video.current;
    if (!v || !length) return;
    const at = Math.min(Math.max(to, 0), length);
    v.currentTime = at;
    setNow(at);
    line.current?.style.setProperty('--cr-video-at', String(at / length));
  };

  const fullScreen = () => {
    if (document.fullscreenElement) return void document.exitFullscreen();
    const el = frame.current;
    if (el?.requestFullscreen) el.requestFullscreen().catch(() => {});
    // An iPhone only gives the whole screen to the video itself.
    else (video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.();
  };

  const keys = (e: KeyboardEvent) => {
    stir();
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const onTimeline = (e.target as Element).matches('input');
    if (onTimeline && /^Arrow(Left|Right)$/.test(e.key)) seek(now + (e.key === 'ArrowRight' ? 5 : -5));
    else if (e.key === ' ' && onTimeline) toggle();
    else if (e.key === 'k') toggle();
    else if (e.key === 'm') setMuted(!muted);
    else if (e.key === 'f') fullScreen();
    else if (e.key === 'c' && captions) setCc(!cc);
    else return;
    e.preventDefault();
  };

  const look = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width) setAim(Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1));
  };

  const parts = chapters.filter((c) => c.at < length).sort((a, b) => a.at - b.at);
  if (length && parts[0]?.at !== 0) parts.unshift({ at: 0, title: '' });
  const ends = parts.map((_, i) => parts[i + 1]?.at ?? length);
  const titleAt = (s: number) => parts.filter((c) => c.at <= s).at(-1)?.title;
  const title = titleAt(now);
  const aimed = aim === undefined ? undefined : aim * length;

  return (
    <figure ref={frame} className={cx('cr-video', className)} aria-label={label} data-playing={playing || undefined} data-quiet={(quiet && playing) || undefined}>
      {/* The keys work from any control in it. */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div className="cr-video__stage" style={ratio ? ({ '--cr-video-ratio': ratio } as CSSProperties) : undefined} onPointerMove={stir} onPointerDown={stir} onFocus={stir} onPointerLeave={() => setQuiet(true)} onKeyDown={keys}>
        {/* Captions are a track when provided; the control bar is the keyboard path. */}
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video
          ref={video}
          className="cr-video__media"
          src={src}
          poster={poster}
          muted={muted}
          playsInline
          preload="metadata"
          onClick={toggle}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onWaiting={() => setWaiting(true)}
          onPlaying={() => setWaiting(false)}
          onCanPlay={() => setWaiting(false)}
          onError={() => setFailed(true)}
          onProgress={(e) => {
            const v = e.currentTarget;
            const end = v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0;
            if (v.duration) setLoaded(end / v.duration);
          }}
          onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
        >
          {captions && <track kind="captions" src={captions.src} label={captions.label ?? 'Captions'} srcLang={captions.lang ?? 'en'} default />}
        </video>
        {failed ? (
          <p role="alert" className="cr-video__failed">
            <AlertIcon />
            {errorMessage}
          </p>
        ) : (
          <>
            {!playing && (
              <button
                type="button"
                className="cr-video__big-play"
                aria-label={`Play ${label}`}
                onClick={() => {
                  // This button goes once it plays.
                  play.current?.focus();
                  toggle();
                }}
              >
                <PlayIcon />
              </button>
            )}
            {waiting && playing && <span className="cr-video__waiting" aria-hidden="true" />}
            {cc && words && (
              <p className="cr-video__captions" lang={captions?.lang}>
                <span>{words}</span>
              </p>
            )}
            <div className="cr-video__bar">
              <div ref={line} className="cr-video__line" style={{ '--cr-video-at': length ? now / length : 0, '--cr-video-loaded': loaded } as CSSProperties} onPointerMove={look} onPointerLeave={() => setAim(undefined)}>
                <div className="cr-video__parts" aria-hidden="true">
                  {(parts.length ? parts : [{ at: 0, title: '' }]).map((part, i) => {
                    const from = length ? part.at / length : 0;
                    const size = length ? (ends[i]! - part.at) / length : 1;
                    return <i key={part.at} style={{ '--cr-video-from': from, '--cr-video-size': size, flexGrow: size } as CSSProperties} data-aimed={(aimed !== undefined && aimed >= part.at && aimed < (ends[i] ?? 1)) || undefined} />;
                  })}
                </div>
                <input
                  type="range"
                  className="cr-video__seek"
                  aria-label="Seek"
                  aria-valuetext={`${time(now)} of ${time(length)}${title ? `, ${title}` : ''}`}
                  min={0}
                  max={length || 0}
                  step={0.1}
                  value={now}
                  onChange={(e) => seek(Number(e.currentTarget.value))}
                />
                <b className="cr-video__knob" aria-hidden="true" />
                {aimed !== undefined && length > 0 && (
                  <span className="cr-video__aim" aria-hidden="true" style={{ '--cr-video-aim': aim } as CSSProperties}>
                    {titleAt(aimed)}
                    <b>{time(aimed)}</b>
                  </span>
                )}
              </div>
              <button ref={play} type="button" className="cr-video__button" data-main="" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}>
                {playing ? <PauseBarsIcon /> : <PlayIcon />}
              </button>
              <span className="cr-video__time">
                {time(now)} <span>/ {time(length)}</span>
              </span>
              <span className="cr-video__chapter">{title}</span>
              {speeds.length > 1 && (
                <button type="button" className="cr-video__button cr-video__words" aria-label={`Speed, ${speed} times`} onClick={() => setSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length]!)}>
                  {speed}×
                </button>
              )}
              {captions && (
                <button type="button" className="cr-video__button cr-video__words" aria-pressed={cc} onClick={() => setCc(!cc)}>
                  CC<span className="cr-visually-hidden"> captions</span>
                </button>
              )}
              <button type="button" className="cr-video__button" aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => setMuted(!muted)}>
                {muted ? <MutedIcon /> : <VolumeIcon />}
              </button>
              <button type="button" className="cr-video__button" aria-label="Full screen" onClick={fullScreen}>
                <ExpandIcon />
              </button>
            </div>
          </>
        )}
      </div>
      {caption && <figcaption className="cr-video__caption">{caption}</figcaption>}
    </figure>
  );
}
