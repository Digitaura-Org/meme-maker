const MAX_CLIP_SECONDS = 30;

export function clampClip(duration: number, start: number, length: number) {
  const safeDuration = Math.max(0, duration);
  const offset = Math.min(Math.max(0, start), Math.max(0, safeDuration - 0.2));
  const maxLength = Math.min(MAX_CLIP_SECONDS, Math.max(0.2, safeDuration - offset));
  return {
    offset,
    duration: Math.min(Math.max(0.4, length), maxLength),
  };
}

function pickRecorderMime() {
  const candidates = [
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
}

export function clipFilename(mimeType: string) {
  return mimeType.includes("mp4") ? "sticker-with-audio.mp4" : "sticker-with-audio.webm";
}

export async function recordStickerClip(
  canvas: HTMLCanvasElement,
  draw: () => void,
  audioBuffer: AudioBuffer,
  start: number,
  length: number,
  onProgress?: (elapsed: number) => void,
) {
  const mimeType = pickRecorderMime();
  if (!mimeType) {
    throw new Error("This browser cannot record a video.");
  }

  const { offset, duration } = clampClip(audioBuffer.duration, start, length);
  const canvasStream = canvas.captureStream(30);
  const videoTrack = canvasStream.getVideoTracks()[0];
  if (!videoTrack) throw new Error("Could not capture the sticker preview.");

  const audioCtx = new AudioContext();
  if (audioCtx.state === "suspended") await audioCtx.resume();

  const source = audioCtx.createBufferSource();
  source.buffer = audioBuffer;
  const destination = audioCtx.createMediaStreamDestination();
  source.connect(destination);

  const mixed = new MediaStream([videoTrack, ...destination.stream.getAudioTracks()]);
  const recorder = new MediaRecorder(mixed, {
    mimeType,
    videoBitsPerSecond: 1_000_000,
    audioBitsPerSecond: 128_000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const stopped = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve();
    recorder.onerror = () => reject(new Error("Recording failed."));
  });

  draw();
  recorder.start(200);
  source.start(0, offset, duration);

  const startedAt = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = (performance.now() - startedAt) / 1000;
      onProgress?.(Math.min(duration, elapsed));
      draw();
      if ("requestFrame" in videoTrack) {
        (videoTrack as CanvasCaptureMediaStreamTrack).requestFrame();
      }
      if (elapsed >= duration) {
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  if (recorder.state === "recording") {
    recorder.requestData();
    recorder.stop();
  }
  try {
    source.stop();
  } catch {
    // The buffer can already be finished when the clip ends.
  }
  await stopped;
  videoTrack.stop();
  await audioCtx.close();

  const blob = new Blob(chunks, { type: mimeType });
  if (!blob.size) throw new Error("The recording was empty.");
  return { blob, filename: clipFilename(mimeType), mimeType };
}
