import { config } from '../../config/index.js';
import { isValidMp4 } from './frameEncoder.js';
import { generatePollinationsVideo } from '../ai/pollinationsVideo.js';
import { generateStabilityImageToVideo } from '../ai/stabilityVideo.js';
import { composePerSecondVideo } from './aiVideoComposer.js';
import { concatVideoSegments } from './frameEncoder.js';

export interface VideoOrchestratorInput {
  promptText: string;
  heroImage: Buffer;
  durationSeconds: number;
}

export interface VideoOrchestratorResult {
  videoBuffer: Buffer;
  durationSeconds: number;
  provider: string;
}

/**
 * Smart video pipeline — tries real AI video first, falls back to cinematic scenes.
 * Priority: Pollinations AI video → Stability image-to-video + extension → Cinematic composer
 */
export async function orchestrateVideoGeneration(
  input: VideoOrchestratorInput
): Promise<VideoOrchestratorResult> {
  const { promptText, heroImage, durationSeconds } = input;

  if (config.ai.pollinationsApiKey) {
    try {
      const aiVideo = await generatePollinationsVideo(promptText, durationSeconds, heroImage);
      if (aiVideo && isValidMp4(aiVideo)) {
        console.log('[Video] Real AI video via Pollinations');
        return { videoBuffer: aiVideo, durationSeconds, provider: 'pollinations-ai-video' };
      }
    } catch (err) {
      console.warn('[Video] Pollinations AI video failed:', err);
    }
  }

  if (config.ai.stabilityApiKey) {
    try {
      const motionClip = await generateStabilityImageToVideo({ imageBuffer: heroImage });
      if (motionClip && isValidMp4(motionClip)) {
        console.log('[Video] Real motion clip via Stability AI');

        const motionDuration = 4;
        if (motionDuration >= durationSeconds) {
          return { videoBuffer: motionClip, durationSeconds: motionDuration, provider: 'stability-i2v' };
        }

        const extension = await composePerSecondVideo(
          promptText,
          heroImage,
          durationSeconds - motionDuration + 1
        );

        const merged = await concatVideoSegments([motionClip, extension], durationSeconds);
        return { videoBuffer: merged, durationSeconds, provider: 'stability-i2v+cinematic' };
      }
    } catch (err) {
      console.warn('[Video] Stability i2v failed:', err);
    }
  }

  console.log('[Video] Per-second AI frames (add API keys for true AI video)');
  const perSecond = await composePerSecondVideo(promptText, heroImage, durationSeconds);
  return { videoBuffer: perSecond, durationSeconds, provider: 'per-second-ai' };
}
