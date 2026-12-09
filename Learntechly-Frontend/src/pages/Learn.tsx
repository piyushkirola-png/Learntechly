import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import {
  absoluteUploadUrl,
  api,
  loadRazorpayScript,
  type BackendLearningData,
  type BackendLearningVideo,
} from "@/lib/api";
import { useShop } from "@/lib/store";
import { formatINR } from "@/lib/data";
import { cn } from "@/utils/cn";

function fmtDuration(s: number | null) {
  if (!s || s <= 0) return "—";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return `${h}h ${rem}m`;
  }
  return `${m}m ${sec}s`;
}
function fmtTime(s: number) {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export default function Learn({ courseId }: { courseId: number }) {
  const { account, openAuth, navigate, toast } = useShop();
  const [data, setData] = useState<BackendLearningData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [playerUrl, setPlayerUrl] = useState<string | null>(null);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [buyingId, setBuyingId] = useState<number | null>(null);

  const load = useCallback(() => {
    if (!account) return;
    api
      .getLearning(courseId)
      .then((d) => setData(d))
      .catch((e: any) => setError(e?.message || "Could not load course"));
  }, [account, courseId]);

  useEffect(() => {
    if (!account) {
      openAuth("user", "signin");
      return;
    }
    setData(null);
    setError(null);
    load();
  }, [account, load, openAuth]);

  useEffect(() => {
    if (!activeId) {
      setPlayerUrl(null);
      setPlayerError(null);
      return;
    }
    let cancelled = false;
    setPlayerUrl(null);
    setPlayerError(null);
    api
      .getVideoUrl(activeId)
      .then((r) => {
        if (!cancelled) setPlayerUrl(r.url);
      })
      .catch((e: any) => {
        if (!cancelled) setPlayerError(e?.message || "Could not load video");
      });
    return () => {
      cancelled = true;
    };
  }, [activeId]);

  const buyLesson = async (video: BackendLearningVideo) => {
    if (!account) return openAuth("user", "signin");
    setBuyingId(video.id);
    try {
      await loadRazorpayScript();
      const order = await api.createLessonOrder(video.id);

      const rzp = new (window as any).Razorpay({
        key: order.key,
        amount: order.amount,
        currency: order.currency,
        name: "Learntechly",
        description: video.title,
        order_id: order.razorpayOrderId,
        prefill: { name: account.name, email: account.email },
        notes: order.notes,
        theme: { color: "#0b1e3f" },
        handler: async (resp: any) => {
          try {
            await api.verifyLessonPayment({
              orderId: order.orderId,
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            toast("Lesson unlocked");
            load();
          } catch (e: any) {
            toast(e?.message || "Payment verification failed", "error");
          } finally {
            setBuyingId(null);
          }
        },
        modal: { ondismiss: () => setBuyingId(null) },
      });
      rzp.open();
    } catch (e: any) {
      toast(e?.message || "Could not start payment", "error");
      setBuyingId(null);
    }
  };

  if (!account) {
    return (
      <div className="wrap flex min-h-[60vh] items-center justify-center py-14">
        <div className="card w-full max-w-md p-7 text-center">
          <h1 className="font-display text-xl font-semibold">
            Sign in to continue
          </h1>
          <button
            type="button"
            onClick={() => openAuth("user", "signin")}
            className="btn btn-primary btn-block mt-4"
          >
            Sign in
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="wrap flex min-h-[60vh] items-center justify-center py-14">
        <div className="card w-full max-w-md p-7 text-center">
          <h1 className="font-display text-xl font-semibold">
            {error === "You have not purchased this course"
              ? "You haven't purchased this course"
              : "Something went wrong"}
          </h1>
          <p className="mt-2 text-[0.82rem] text-muted">{error}</p>
          <button
            type="button"
            onClick={() => navigate("dashboard")}
            className="btn btn-primary btn-sm mt-4"
          >
            Back to dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="wrap py-14 text-center text-[0.8rem] text-muted">
        Loading…
      </div>
    );
  }

  const { course, videos } = data;

  return (
    <div className="wrap py-6 md:py-8">
      <button
        type="button"
        onClick={() => navigate("dashboard")}
        className="mb-4 flex items-center gap-1.5 text-[0.72rem] text-muted hover:text-ink"
      >
        <Icon name="arrowLeft" size={12} /> Back to dashboard
      </button>

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-paper p-4">
        {course.imageUrl ? (
          <img
            src={absoluteUploadUrl(course.imageUrl)}
            alt=""
            className="h-16 w-24 rounded-lg object-cover"
          />
        ) : (
          <div className="h-16 w-24 rounded-lg bg-cream-deep" />
        )}
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{course.categoryName}</p>
          <h1 className="display mt-0.5 text-[clamp(1.2rem,2.5vw,1.8rem)]">
            {course.title}
          </h1>
          <p className="mt-1 text-[0.7rem] text-muted">
            {videos.length} lesson{videos.length === 1 ? "" : "s"}
            {course.courseLength ? ` · ${course.courseLength}` : ""}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {videos.length === 0 ? (
          <div className="card p-10 text-center">
            <p className="text-[0.8rem] text-muted">
              No videos have been published for this course yet.
            </p>
          </div>
        ) : (
          videos.map((v, idx) => (
            <LessonRow
              key={v.id}
              index={idx}
              video={v}
              active={activeId === v.id}
              playerUrl={activeId === v.id ? playerUrl : null}
              playerError={activeId === v.id ? playerError : null}
              buying={buyingId === v.id}
              onPlay={() => {
                if (v.locked) return;
                setActiveId(v.id);
              }}
              onDeactivate={() => setActiveId(null)}
              onBuy={() => buyLesson(v)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function LessonRow({
  index,
  video,
  active,
  playerUrl,
  playerError,
  buying,
  onPlay,
  onDeactivate,
  onBuy,
}: {
  index: number;
  video: BackendLearningVideo;
  active: boolean;
  playerUrl: string | null;
  playerError: string | null;
  buying: boolean;
  onPlay: () => void;
  onDeactivate: () => void;
  onBuy: () => void;
}) {
  const locked = video.locked;
  const done = !!video.completedAt;
  const started = video.lastPositionSeconds > 0;
  const actionLabel = done ? "Replay" : started ? "Resume" : "Start";

  return (
    <div
      className={cn(
        "card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center",
        active && "ring-2 ring-plum/30",
        locked && "bg-cream/40",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-muted">
          Lesson {index + 1}
        </p>
        <h3 className="mt-0.5 font-display text-[0.98rem] font-semibold">
          {video.title}
        </h3>
        <p className="mt-1 text-[0.7rem] text-muted">
          {fmtDuration(video.durationSeconds)}
          {!locked && started && !done && (
            <span> · stopped at {fmtTime(video.lastPositionSeconds)}</span>
          )}
          {done && <span className="text-emerald-700"> · completed</span>}
          {locked && video.price > 0 && (
            <span className="text-coral"> · {formatINR(video.price)}</span>
          )}
        </p>

        <div className="mt-2">
          {locked ? (
            video.price > 0 ? (
              <button
                type="button"
                onClick={onBuy}
                disabled={buying}
                className="btn btn-sm btn-primary"
              >
                {buying
                  ? "Opening…"
                  : `Buy this lesson · ${formatINR(video.price)}`}
              </button>
            ) : (
              <span className="text-[0.68rem] text-muted">
                Not available for purchase yet
              </span>
            )
          ) : (
            <button
              type="button"
              onClick={active ? onDeactivate : onPlay}
              className={cn(
                "btn btn-sm",
                active ? "btn-outline" : "btn-primary",
              )}
            >
              {active ? (
                "Close player"
              ) : (
                <>
                  {actionLabel} <Icon name="play" size={11} />
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="w-full shrink-0 sm:w-[320px]">
        {locked ? (
          <div className="grid aspect-video w-full place-items-center rounded-xl border border-line bg-cream-deep text-muted">
            <div className="text-center">
              <Icon name="lock" size={26} />
              <p className="mt-1 text-[0.65rem]">Locked</p>
            </div>
          </div>
        ) : active ? (
          playerError ? (
            <div className="grid aspect-video w-full place-items-center rounded-xl bg-black text-[0.75rem] text-red-400">
              {playerError}
            </div>
          ) : playerUrl ? (
            <CustomVideoPlayer
              key={video.id}
              src={playerUrl}
              videoId={video.id}
              durationSeconds={video.durationSeconds}
              startAt={video.lastPositionSeconds}
            />
          ) : (
            <div className="grid aspect-video w-full place-items-center rounded-xl bg-black text-[0.75rem] text-white/60">
              Loading video…
            </div>
          )
        ) : (
          <button
            type="button"
            onClick={onPlay}
            className="group relative grid aspect-video w-full place-items-center overflow-hidden rounded-xl bg-black text-white"
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-white/20 backdrop-blur transition group-hover:bg-white/30">
              <Icon name="play" size={22} className="ml-0.5" />
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

function CustomVideoPlayer({
  src,
  videoId,
  durationSeconds,
  startAt,
}: {
  src: string;
  videoId: number;
  durationSeconds: number | null;
  startAt: number;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(durationSeconds || 0);
  const [fullscreen, setFullscreen] = useState(false);
  const lastSaved = useRef(0);

  const saveProgress = useCallback(
    async (position: number) => {
      if (Math.abs(position - lastSaved.current) < 5) return;
      lastSaved.current = position;
      try {
        await api.updateVideoProgress(videoId, position);
      } catch { }
    },
    [videoId],
  );

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onLoaded = () => {
      setDuration(v.duration || durationSeconds || 0);
      if (startAt && startAt > 0 && startAt < v.duration - 2) {
        try {
          v.currentTime = startAt;
        } catch { }
      }
      v.play().catch(() => { });
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => {
      setPlaying(false);
      saveProgress(Math.floor(v.currentTime));
    };
    const onTime = () => {
      setCurrent(v.currentTime);
      const pos = Math.floor(v.currentTime);
      if (pos > 0 && pos % 15 === 0) saveProgress(pos);
    };
    const onEnded = () => {
      setPlaying(false);
      saveProgress(Math.max(durationSeconds || 0, Math.floor(v.duration)));
    };
    v.addEventListener("loadedmetadata", onLoaded);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("ended", onEnded);
    return () => {
      v.removeEventListener("loadedmetadata", onLoaded);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("ended", onEnded);
    };
  }, [src]);

  useEffect(() => {
    const onFs = () =>
      setFullscreen(document.fullscreenElement === wrapRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggle = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => { });
    else v.pause();
  };
  const skip = (d: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + d));
  };
  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };
  const toggleFs = async () => {
    const el = wrapRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) await el.requestFullscreen();
      else await document.exitFullscreen();
    } catch { }
  };
  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const v = videoRef.current;
    if (!v || !duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    v.currentTime = ratio * duration;
  };
  const pct = duration > 0 ? (current / duration) * 100 : 0;

  return (
    <div
      ref={wrapRef}
      className={cn(
        "relative w-full overflow-hidden rounded-xl bg-black",
        fullscreen ? "flex h-full w-full items-center" : "aspect-video",
      )}
    >
      <video ref={videoRef} src={src} playsInline className="h-full w-full" />
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/60 via-transparent to-transparent">
        <div
          className="mx-2 mb-1 h-1.5 cursor-pointer rounded-full bg-white/30"
          onClick={seek}
        >
          <div
            className="h-full rounded-full bg-lime"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 px-2 pb-2 text-white">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => skip(-10)}
              className="rounded-md bg-white/15 px-2 py-1 text-[0.6rem] hover:bg-white/25"
            >
              −10s
            </button>
            <button
              type="button"
              onClick={toggle}
              className="grid h-8 w-8 place-items-center rounded-md bg-white/15 hover:bg-white/25"
            >
              <Icon name={playing ? "minus" : "play"} size={13} />
            </button>
            <button
              type="button"
              onClick={() => skip(10)}
              className="rounded-md bg-white/15 px-2 py-1 text-[0.6rem] hover:bg-white/25"
            >
              +10s
            </button>
            <span className="ml-1 text-[0.6rem] tabular-nums text-white/80">
              {fmtTime(current)} / {fmtTime(duration)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              className="rounded-md bg-white/15 px-2 py-1 text-[0.62rem] hover:bg-white/25"
            >
              {muted ? "Unmute" : "Mute"}
            </button>
            <button
              type="button"
              onClick={toggleFs}
              className="rounded-md bg-white/15 px-2 py-1 text-[0.62rem] hover:bg-white/25"
            >
              {fullscreen ? "Minimize" : "Maximize"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}