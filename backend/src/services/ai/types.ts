export interface ImageGenerationInput {
  prompt: string;
  originalPrompt?: string;
  width?: number;
  height?: number;
  style?: string;
}

export interface ImageGenerationResult {
  imageBuffer: Buffer;
  width: number;
  height: number;
  provider: string;
  revisedPrompt?: string;
}

export interface VideoGenerationInput {
  imageBuffer: Buffer;
  eventName: string;
  promptText: string;
  logoBuffer?: Buffer;
  primaryColor: string;
  secondaryColor: string;
  durationSeconds: number;
}

export interface VideoGenerationResult {
  videoBuffer: Buffer;
  durationSeconds: number;
  provider: string;
}

export interface SpeechToTextInput {
  audioBuffer: Buffer;
  mimeType: string;
  clientTranscript?: string;
}

export interface SpeechToTextResult {
  transcript: string;
  provider: string;
}

export interface PromptEnhancementInput {
  prompt: string;
  eventName: string;
  brandContext?: string;
}

export interface PromptEnhancementResult {
  enhancedPrompt: string;
  provider: string;
}

export interface AIImageProvider {
  readonly name: string;
  generateImage(input: ImageGenerationInput): Promise<ImageGenerationResult>;
}

export interface AIVideoProvider {
  readonly name: string;
  generateVideo(input: VideoGenerationInput): Promise<VideoGenerationResult>;
}

export interface AISpeechProvider {
  readonly name: string;
  transcribe(input: SpeechToTextInput): Promise<SpeechToTextResult>;
}

export interface AIPromptProvider {
  readonly name: string;
  enhancePrompt(input: PromptEnhancementInput): Promise<PromptEnhancementResult>;
}
