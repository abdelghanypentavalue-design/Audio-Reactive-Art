export const en = {
  common: {
    start: 'Start',
    back: 'Back',
    generate: 'Generate',
    loading: 'Loading...',
    error: 'Something went wrong',
    eventNotFound: 'Event not found',
    english: 'English',
    arabic: 'العربية',
  },
  welcome: {
    subtitle: 'Speak or type to create your branded AI artwork',
    tagline1: 'AI Image + Video Generation',
    tagline2: 'Speak or Type Your Vision',
    tagline3: 'Share Instantly via QR Code',
    featureImage: 'AI Image',
    featureVideo: 'AI Video',
    featureShare: 'Instant Share',
  },
  interact: {
    chooseTitle: 'Choose Your Input',
    chooseSubtitle: 'How would you like to create?',
    speak: 'Speak',
    typePrompt: 'Type Prompt',
    speakTitle: 'Speak Your Vision',
    speakSubtitle: 'Record up to {{seconds}} seconds',
    startRecording: 'Start Recording',
    stopRecording: 'Stop Recording',
    typeTitle: 'Type Your Prompt',
    typeSubtitle: 'Describe what you want to create',
    placeholder: 'A cosmic landscape with vibrant neon colors...',
    generatingTitle: 'Generating Magic',
    generatingSubtitle: 'Creating HD image + cinematic AI video (2–5 min for best quality)...',
    micDenied: 'Microphone access denied',
    generationFailed: 'Generation failed',
    offlineSaved: 'Saved offline — will retry when connected',
  },
  result: {
    title: 'Your Creation',
    subtitle: 'Scan to download and share',
    yourVision: 'Your Vision',
    imageLabel: 'Image',
    videoLabel: 'Video',
    scanQr: 'Scan to Download & Share',
    createAnother: 'Create Another',
    noResult: 'No result found',
    startOver: 'Start Over',
    tapToExpand: 'Tap to view full image',
    tapToClose: 'Tap anywhere or ✕ to close',
  },
  share: {
    title: 'Download & Share',
    downloadImage: 'Download Image',
    downloadVideo: 'Download Video',
    notFound: 'Content not found',
  },
  gallery: {
    title: 'Live Gallery',
    subtitle: 'Latest creations from guests',
    empty: 'Gallery will populate as guests create art',
  },
  admin: {
    title: 'Admin Login',
    signIn: 'Sign In',
    logout: 'Logout',
    events: 'Events',
    analytics: 'Analytics',
    moderation: 'Moderation',
    storage: 'Storage',
    sessions: 'Sessions',
    images: 'Images',
    videos: 'Videos',
    downloads: 'Downloads',
    qrScans: 'QR Scans',
    avgSession: 'Avg Session (s)',
    usedMb: 'Used (MB)',
    noEvents: 'No events yet',
    loginFailed: 'Login failed',
  },
} as const;

export type TranslationKeys = {
  common: Record<keyof typeof en.common, string>;
  welcome: Record<keyof typeof en.welcome, string>;
  interact: Record<keyof typeof en.interact, string>;
  result: Record<keyof typeof en.result, string>;
  share: Record<keyof typeof en.share, string>;
  gallery: Record<keyof typeof en.gallery, string>;
  admin: Record<keyof typeof en.admin, string>;
};
