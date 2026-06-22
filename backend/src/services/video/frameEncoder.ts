import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { nanoid } from 'nanoid';
import sharp from 'sharp';
import { config } from '../../config/index.js';

const execFileAsync = promisify(execFile);

let ffmpegPath: string | null = null;

async function getFfmpegPath(): Promise<string> {
  if (ffmpegPath) return ffmpegPath;

  try {
    const mod = await import('ffmpeg-static');
    const bin = (mod.default ?? mod) as unknown as string | undefined;
    if (bin && typeof bin === 'string') {
      await fs.access(bin);
      ffmpegPath = bin;
      return bin;
    }
  } catch {
    // fallback
  }

  ffmpegPath = 'ffmpeg';
  return 'ffmpeg';
}

export function isValidMp4(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;
  const box = buffer.slice(4, 8).toString('ascii');
  return box === 'ftyp' || box === 'mdat' || box === 'moov';
}

const ENCODE_ARGS = {
  crf: '15',
  preset: 'medium',
  profile: 'high',
  tune: 'film',
};

const MOTION_PROFILES = [
  { zoom: 'min(zoom+0.0008,1.18)', x: 'iw/2-(iw/zoom/2)', y: 'ih/2-(ih/zoom/2)' },
  { zoom: 'if(lte(zoom,1.0),1.12,max(1.001,zoom-0.0008))', x: 'iw/2-(iw/zoom/2)+40*on/30', y: 'ih/2-(ih/zoom/2)' },
  { zoom: 'min(zoom+0.001,1.22)', x: 'iw/2-(iw/zoom/2)', y: 'ih/2-(ih/zoom/2)+15*sin(on/15)' },
  { zoom: 'if(lte(zoom,1.0),1.15,max(1.001,zoom-0.0006))', x: 'iw/2-(iw/zoom/2)-35*on/30', y: 'ih/2-(ih/zoom/2)' },
  { zoom: 'min(zoom+0.0005,1.10)', x: 'iw/2-(iw/zoom/2)', y: 'ih/2-(ih/zoom/2)' },
];

async function createMotionClip(
  image: Buffer,
  clipPath: string,
  durationSec: number,
  fps: number,
  motionIndex: number
): Promise<void> {
  const width = config.video.width;
  const height = config.video.height;
  const ffmpeg = await getFfmpegPath();
  const tempDir = path.dirname(clipPath);
  const imgPath = path.join(tempDir, `img_${nanoid()}.jpg`);

  await sharp(image)
    .resize(width, height, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
    .jpeg({ quality: 96, mozjpeg: true })
    .toFile(imgPath);

  const motion = MOTION_PROFILES[motionIndex % MOTION_PROFILES.length];
  const frames = Math.ceil(durationSec * fps);

  const vf = [
    `zoompan=z='${motion.zoom}':d=${frames}:x='${motion.x}':y='${motion.y}':s=${width}x${height}:fps=${fps}`,
    'eq=contrast=1.05:saturation=1.08:brightness=0.02',
    'unsharp=5:5:0.4:5:5:0.0',
  ].join(',');

  await execFileAsync(ffmpeg, [
    '-y',
    '-loop', '1',
    '-i', imgPath,
    '-vf', vf,
    '-t', String(durationSec),
    '-c:v', 'libx264',
    '-preset', ENCODE_ARGS.preset,
    '-crf', ENCODE_ARGS.crf,
    '-profile:v', ENCODE_ARGS.profile,
    '-tune', ENCODE_ARGS.tune,
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    clipPath,
  ], { timeout: 120000 });

  await fs.rm(imgPath, { force: true }).catch(() => {});
}

/**
 * Cinematic video from scene images: smooth crossfades, film-grade motion, no text.
 */
export async function createCinematicVideoFromScenes(
  sceneImages: Buffer[],
  sceneDurationSec: number,
  fps = config.video.fps,
  fadeDuration = 0.7
): Promise<Buffer> {
  if (sceneImages.length === 0) throw new Error('No scenes to encode');

  const ffmpeg = await getFfmpegPath();
  const tempDir = path.join(os.tmpdir(), `arae-cine-${nanoid()}`);
  await fs.mkdir(tempDir, { recursive: true });

  try {
    const clipPaths: string[] = [];

    for (let i = 0; i < sceneImages.length; i++) {
      const clipPath = path.join(tempDir, `scene_${String(i).padStart(3, '0')}.mp4`);
      await createMotionClip(sceneImages[i], clipPath, sceneDurationSec, fps, i);
      clipPaths.push(clipPath);
    }

    if (clipPaths.length === 1) {
      return fs.readFile(clipPaths[0]);
    }

    const outputPath = path.join(tempDir, 'cinematic.mp4');

    if (clipPaths.length === 2) {
      const offset = sceneDurationSec - fadeDuration;
      await execFileAsync(ffmpeg, [
        '-y',
        '-i', clipPaths[0],
        '-i', clipPaths[1],
        '-filter_complex',
        `[0:v][1:v]xfade=transition=fadeblack:duration=${fadeDuration}:offset=${offset}[v]`,
        '-map', '[v]',
        '-c:v', 'libx264',
        '-preset', ENCODE_ARGS.preset,
        '-crf', ENCODE_ARGS.crf,
        '-profile:v', ENCODE_ARGS.profile,
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        outputPath,
      ], { timeout: 180000 });
    } else {
      let filter = '';
      let lastLabel = '0:v';

      for (let i = 1; i < clipPaths.length; i++) {
        const outLabel = i === clipPaths.length - 1 ? 'v' : `v${i}`;
        const offset = (sceneDurationSec - fadeDuration) * i;
        filter += `[${lastLabel}][${i}:v]xfade=transition=fadeblack:duration=${fadeDuration}:offset=${offset}[${outLabel}];`;
        lastLabel = outLabel;
      }

      const inputs = clipPaths.flatMap((p) => ['-i', p]);

      await execFileAsync(ffmpeg, [
        '-y',
        ...inputs,
        '-filter_complex', filter.slice(0, -1),
        '-map', '[v]',
        '-c:v', 'libx264',
        '-preset', ENCODE_ARGS.preset,
        '-crf', ENCODE_ARGS.crf,
        '-profile:v', ENCODE_ARGS.profile,
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        outputPath,
      ], { timeout: 300000 });
    }

    const output = await fs.readFile(outputPath);
    if (!isValidMp4(output)) throw new Error('Invalid cinematic MP4');
    return output;
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

/** Concatenate AI video segments with crossfade transitions. */
export async function concatVideoSegments(
  segments: Buffer[],
  targetDurationSeconds: number
): Promise<Buffer> {
  const ffmpeg = await getFfmpegPath();
  const tempDir = path.join(os.tmpdir(), `arae-concat-${nanoid()}`);
  await fs.mkdir(tempDir, { recursive: true });

  try {
    const segmentPaths: string[] = [];

    for (let i = 0; i < segments.length; i++) {
      const segPath = path.join(tempDir, `seg_${i}.mp4`);
      await fs.writeFile(segPath, segments[i]);
      segmentPaths.push(segPath);
    }

    const outputPath = path.join(tempDir, 'merged.mp4');

    if (segmentPaths.length === 1) {
      await execFileAsync(ffmpeg, [
        '-y', '-i', segmentPaths[0],
        '-t', String(targetDurationSeconds),
        '-c:v', 'libx264', '-preset', ENCODE_ARGS.preset, '-crf', ENCODE_ARGS.crf,
        '-profile:v', ENCODE_ARGS.profile, '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
        outputPath,
      ], { timeout: 120000 });
    } else {
      const listPath = path.join(tempDir, 'list.txt');
      await fs.writeFile(
        listPath,
        segmentPaths.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n')
      );

      await execFileAsync(ffmpeg, [
        '-y', '-f', 'concat', '-safe', '0', '-i', listPath,
        '-c:v', 'libx264', '-preset', ENCODE_ARGS.preset, '-crf', ENCODE_ARGS.crf,
        '-profile:v', ENCODE_ARGS.profile, '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
        '-t', String(targetDurationSeconds),
        outputPath,
      ], { timeout: 300000 });
    }

    const output = await fs.readFile(outputPath);
    if (!isValidMp4(output)) throw new Error('Invalid concatenated MP4');
    return output;
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

/** Upscale a short AI video clip to target resolution. */
export async function upscaleVideoToHd(
  buffer: Buffer,
  width: number,
  height: number
): Promise<Buffer> {
  const ffmpeg = await getFfmpegPath();
  const tempDir = path.join(os.tmpdir(), `arae-upscale-${nanoid()}`);
  await fs.mkdir(tempDir, { recursive: true });

  const inputPath = path.join(tempDir, 'input.mp4');
  const outputPath = path.join(tempDir, 'output.mp4');

  try {
    await fs.writeFile(inputPath, buffer);

    await execFileAsync(ffmpeg, [
      '-y', '-i', inputPath,
      '-vf', `scale=${width}:${height}:flags=lanczos,unsharp=5:5:0.5:5:5:0.0`,
      '-c:v', 'libx264', '-preset', ENCODE_ARGS.preset, '-crf', ENCODE_ARGS.crf,
      '-profile:v', ENCODE_ARGS.profile, '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      outputPath,
    ], { timeout: 120000 });

    return fs.readFile(outputPath);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

/** One unique AI frame per second — fast crossfades, no repeated static image. */
export async function createPerSecondVideo(
  secondImages: Buffer[],
  durationSeconds: number,
  fps = config.video.fps
): Promise<Buffer> {
  if (secondImages.length === 0) throw new Error('No frames to encode');

  const fade = 0.12;
  const n = secondImages.length;
  const clipDuration = (durationSeconds + (n - 1) * fade) / n;

  return createCinematicVideoFromScenes(secondImages, clipDuration, fps, fade);
}

/** Legacy per-second clip encoder. */
export async function createVideoFromSecondClips(
  secondImages: Buffer[],
  durationSeconds: number,
  fps = config.video.fps
): Promise<Buffer> {
  return createPerSecondVideo(secondImages, durationSeconds, fps);
}

export async function createVideoFromFrames(
  frames: Buffer[],
  durationSeconds: number
): Promise<Buffer> {
  if (frames.length === 0) throw new Error('No frames to encode');
  return createPerSecondVideo(frames, durationSeconds, config.video.fps);
}
