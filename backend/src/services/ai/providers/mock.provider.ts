import sharp from 'sharp';
import type {
  AIImageProvider,
  ImageGenerationInput,
  ImageGenerationResult,
  AIVideoProvider,
  VideoGenerationInput,
  VideoGenerationResult,
  AISpeechProvider,
  SpeechToTextInput,
  SpeechToTextResult,
  AIPromptProvider,
  PromptEnhancementInput,
  PromptEnhancementResult,
} from '../types.js';
import { fetchPollinationsImage } from '../pollinations.js';
import { isPlaceholderImage } from '../placeholderDetection.js';
import { buildSubjectArtSvg } from '../subjectArt.js';
import { orchestrateVideoGeneration } from '../../video/videoOrchestrator.js';

export class MockImageProvider implements AIImageProvider {
  readonly name = 'mock';

  async generateImage(input: ImageGenerationInput): Promise<ImageGenerationResult> {
    const width = input.width ?? 1024;
    const height = input.height ?? 1024;
    const displayPrompt = input.originalPrompt ?? input.prompt;
    const generationPrompt = input.prompt || displayPrompt;
    const promptVariants = [
      generationPrompt,
      `${displayPrompt}, cinematic photorealistic, 4K ultra detailed`,
      `${displayPrompt}, realistic photo, sharp focus`,
      displayPrompt,
    ];

    let imageBuffer: Buffer | null = null;
    for (let i = 0; i < promptVariants.length; i++) {
      imageBuffer = await fetchPollinationsImage(promptVariants[i], 1920, 1080, i * 4201);
      if (imageBuffer && !(await isPlaceholderImage(imageBuffer))) break;
      imageBuffer = null;
    }

    if (!imageBuffer) {
      const svg = buildSubjectArtSvg(displayPrompt, width, height);
      imageBuffer = await sharp(Buffer.from(svg)).png({ compressionLevel: 6 }).toBuffer();
    }

    return { imageBuffer, width, height, provider: this.name, revisedPrompt: generationPrompt };
  }
}

export class MockVideoProvider implements AIVideoProvider {
  readonly name = 'mock';

  async generateVideo(input: VideoGenerationInput): Promise<VideoGenerationResult> {
    console.log(`[Video] Generating prompt-matched video for: "${input.promptText}"`);

    const result = await orchestrateVideoGeneration({
      promptText: input.promptText,
      heroImage: input.imageBuffer,
      durationSeconds: input.durationSeconds,
    });

    return {
      videoBuffer: result.videoBuffer,
      durationSeconds: result.durationSeconds,
      provider: result.provider,
    };
  }
}

export class MockSpeechProvider implements AISpeechProvider {
  readonly name = 'mock';

  async transcribe(input: SpeechToTextInput): Promise<SpeechToTextResult> {
    if (input.clientTranscript?.trim()) {
      return { transcript: input.clientTranscript.trim(), provider: 'client' };
    }
    return {
      transcript: 'A vibrant cosmic landscape with neon colors and flowing energy',
      provider: this.name,
    };
  }
}

export class MockPromptProvider implements AIPromptProvider {
  readonly name = 'mock';

  async enhancePrompt(input: PromptEnhancementInput): Promise<PromptEnhancementResult> {
    const enhanced = `${input.prompt}, cinematic photorealistic scene, natural motion and lighting, professional film quality, 4K ultra sharp, no text overlay`;
    return { enhancedPrompt: enhanced, provider: this.name };
  }
}
