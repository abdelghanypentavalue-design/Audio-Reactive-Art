import OpenAI from 'openai';
import { config } from '../../../config/index.js';
import type {
  AIImageProvider,
  ImageGenerationInput,
  ImageGenerationResult,
  AISpeechProvider,
  SpeechToTextInput,
  SpeechToTextResult,
  AIPromptProvider,
  PromptEnhancementInput,
  PromptEnhancementResult,
} from '../types.js';

export class OpenAIImageProvider implements AIImageProvider {
  readonly name = 'openai';
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({ apiKey: config.ai.openaiApiKey });
  }

  async generateImage(input: ImageGenerationInput): Promise<ImageGenerationResult> {
    const userVision = input.originalPrompt ?? input.prompt;
    const fullPrompt = `Create artwork depicting: "${userVision}". ${input.prompt}`;

    const response = await this.client.images.generate({
      model: config.ai.openaiImageModel,
      prompt: fullPrompt,
      n: 1,
      size: '1024x1024',
      quality: 'hd',
      response_format: 'b64_json',
    });

    const data = response.data?.[0];
    if (!data?.b64_json) throw new Error('OpenAI image generation failed');

    return {
      imageBuffer: Buffer.from(data.b64_json, 'base64'),
      width: 1024,
      height: 1024,
      provider: this.name,
      revisedPrompt: data.revised_prompt,
    };
  }
}

export class OpenAISpeechProvider implements AISpeechProvider {
  readonly name = 'openai';
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({ apiKey: config.ai.openaiApiKey });
  }

  async transcribe(input: SpeechToTextInput): Promise<SpeechToTextResult> {
    if (input.clientTranscript?.trim()) {
      return { transcript: input.clientTranscript.trim(), provider: 'client' };
    }

    const file = new File([input.audioBuffer], 'audio.webm', { type: input.mimeType });
    const response = await this.client.audio.transcriptions.create({
      model: config.ai.openaiWhisperModel,
      file,
      language: 'en',
    });

    return { transcript: response.text.trim(), provider: this.name };
  }
}

export class OpenAIPromptProvider implements AIPromptProvider {
  readonly name = 'openai';
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({ apiKey: config.ai.openaiApiKey });
  }

  async enhancePrompt(input: PromptEnhancementInput): Promise<PromptEnhancementResult> {
    const response = await this.client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a creative prompt engineer for brand activation events. Enhance user prompts into vivid, professional image generation prompts. Event: ${input.eventName}. ${input.brandContext ?? ''} Keep it safe, brand-appropriate, and visually striking. Return only the enhanced prompt, no explanation.`,
        },
        { role: 'user', content: input.prompt },
      ],
      max_tokens: 300,
      temperature: 0.7,
    });

    const enhanced = response.choices[0]?.message?.content?.trim() ?? input.prompt;
    return { enhancedPrompt: enhanced, provider: this.name };
  }
}
