import type {
  AIImageProvider,
  AIVideoProvider,
  AISpeechProvider,
  AIPromptProvider,
} from './types.js';
import { config } from '../../config/index.js';
import {
  OpenAIImageProvider,
  OpenAISpeechProvider,
  OpenAIPromptProvider,
} from './providers/openai.provider.js';
import {
  MockImageProvider,
  MockVideoProvider,
  MockSpeechProvider,
  MockPromptProvider,
} from './providers/mock.provider.js';

class AIProviderRegistry {
  private imageProviders = new Map<string, AIImageProvider>();
  private videoProviders = new Map<string, AIVideoProvider>();
  private speechProviders = new Map<string, AISpeechProvider>();
  private promptProviders = new Map<string, AIPromptProvider>();

  constructor() {
    this.registerDefaults();
  }

  private registerDefaults(): void {
    const mockImage = new MockImageProvider();
    const mockVideo = new MockVideoProvider();
    const mockSpeech = new MockSpeechProvider();
    const mockPrompt = new MockPromptProvider();

    this.imageProviders.set('mock', mockImage);
    this.videoProviders.set('mock', mockVideo);
    this.speechProviders.set('mock', mockSpeech);
    this.promptProviders.set('mock', mockPrompt);

    if (config.ai.openaiApiKey) {
      this.imageProviders.set('openai', new OpenAIImageProvider());
      this.speechProviders.set('openai', new OpenAISpeechProvider());
      this.promptProviders.set('openai', new OpenAIPromptProvider());
    }

    // Future provider stubs - register when API keys available
    // this.imageProviders.set('flux', new FluxImageProvider());
    // this.imageProviders.set('stability', new StabilityImageProvider());
    // this.imageProviders.set('gemini', new GeminiImageProvider());
  }

  registerImageProvider(name: string, provider: AIImageProvider): void {
    this.imageProviders.set(name, provider);
  }

  registerVideoProvider(name: string, provider: AIVideoProvider): void {
    this.videoProviders.set(name, provider);
  }

  getImageProvider(name?: string): AIImageProvider {
    const providerName = name ?? config.ai.imageProvider;
    const provider = this.imageProviders.get(providerName);
    if (!provider) {
      return this.imageProviders.get('mock')!;
    }
    return provider;
  }

  getVideoProvider(name?: string): AIVideoProvider {
    const providerName = name ?? config.ai.videoProvider;
    const provider = this.videoProviders.get(providerName);
    if (!provider) {
      return this.videoProviders.get('mock')!;
    }
    return provider;
  }

  getSpeechProvider(name?: string): AISpeechProvider {
    const providerName = name ?? config.ai.speechProvider;
    const provider = this.speechProviders.get(providerName);
    if (!provider) {
      return this.speechProviders.get('mock')!;
    }
    return provider;
  }

  getPromptProvider(name?: string): AIPromptProvider {
    const name_ = name ?? (config.ai.openaiApiKey ? 'openai' : 'mock');
    const provider = this.promptProviders.get(name_);
    if (!provider) {
      return this.promptProviders.get('mock')!;
    }
    return provider;
  }

  listProviders(): { image: string[]; video: string[]; speech: string[]; prompt: string[] } {
    return {
      image: Array.from(this.imageProviders.keys()),
      video: Array.from(this.videoProviders.keys()),
      speech: Array.from(this.speechProviders.keys()),
      prompt: Array.from(this.promptProviders.keys()),
    };
  }
}

export const aiRegistry = new AIProviderRegistry();
