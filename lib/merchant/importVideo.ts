const MEDIA_TIMEOUT_MS = 15_000;

function waitForEvent(video: HTMLVideoElement, event: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = (action: () => void) => {
      window.clearTimeout(timer);
      video.removeEventListener(event, onEvent);
      video.removeEventListener("error", onError);
      action();
    };
    const onEvent = () => done(resolve);
    const onError = () => done(() => reject(new Error("VIDEO_UNREADABLE")));
    const timer = window.setTimeout(onError, MEDIA_TIMEOUT_MS);
    video.addEventListener(event, onEvent);
    video.addEventListener("error", onError);
  });
}

async function openVideo(src: string): Promise<HTMLVideoElement> {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  const loaded = waitForEvent(video, "loadedmetadata");
  video.src = src;
  await loaded;
  return video;
}

function closeVideo(video: HTMLVideoElement) {
  video.removeAttribute("src");
  video.load();
}

/** Duration in seconds, one decimal. Throws when the browser cannot read the file. */
export async function readVideoDuration(src: string): Promise<number> {
  const video = await openVideo(src);
  try {
    if (!Number.isFinite(video.duration)) {
      // Recorded webm files report Infinity until the end is reached.
      const changed = waitForEvent(video, "durationchange");
      video.currentTime = Number.MAX_SAFE_INTEGER;
      await changed;
    }
    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      throw new Error("VIDEO_UNREADABLE");
    }
    return Math.round(video.duration * 10) / 10;
  } finally {
    closeVideo(video);
  }
}

/** Evenly spaced square thumbnails. Best effort: returns what could be read. */
export async function captureVideoFrames(
  src: string,
  duration: number,
  count = 4,
): Promise<string[]> {
  const frames: string[] = [];
  let video: HTMLVideoElement | null = null;
  try {
    video = await openVideo(src);
    const size = 240;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return frames;
    for (let i = 0; i < count; i += 1) {
      const seeked = waitForEvent(video, "seeked");
      video.currentTime = (duration * (i + 0.5)) / count;
      await seeked;
      const side = Math.min(video.videoWidth, video.videoHeight);
      if (!side) return frames;
      ctx.drawImage(
        video,
        (video.videoWidth - side) / 2,
        (video.videoHeight - side) / 2,
        side,
        side,
        0,
        0,
        size,
        size,
      );
      frames.push(canvas.toDataURL("image/jpeg", 0.7));
    }
  } catch {
    // The preview still works without thumbnails.
  } finally {
    if (video) closeVideo(video);
  }
  return frames;
}
