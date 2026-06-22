import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Audio } from 'expo-av';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedBackground } from '../../../src/components/AnimatedBackground';
import { ScreenContainer, Heading } from '../../../src/components/ScreenContainer';
import { Button } from '../../../src/components/Button';
import { LanguageSwitcher } from '../../../src/components/LanguageSwitcher';
import { BrandBadge } from '../../../src/components/AnimatedBrandLogo';
import { api } from '../../../src/services/api';
import { useSessionStore } from '../../../src/stores/session';
import { enqueueOfflineItem } from '../../../src/services/offline';
import { useI18n, interpolate } from '../../../src/i18n';
import { recognizeSpeechWithTimeout, isSpeechRecognitionSupported } from '../../../src/services/speechRecognition';
import { COLORS, MAX_PROMPT_LENGTH, MAX_VOICE_SECONDS } from '../../../src/constants/config';

type Mode = 'choose' | 'speak' | 'type';

export default function InteractScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { event, sessionToken, setGenerating, setGenerationResult, setError } = useSessionStore();
  const { t, locale, isRTL } = useI18n();

  const [mode, setMode] = useState<Mode>('choose');
  const [prompt, setPrompt] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');

  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transcriptRef = useRef<string>('');

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recordingRef.current?.stopAndUnloadAsync().catch(() => {});
    };
  }, []);

  const startRecording = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });

      transcriptRef.current = '';
      setLiveTranscript('');

      if (Platform.OS === 'web' && isSpeechRecognitionSupported()) {
        recognizeSpeechWithTimeout(locale, MAX_VOICE_SECONDS * 1000)
          .then((text) => {
            transcriptRef.current = text;
            setLiveTranscript(text);
          })
          .catch(() => {});
      }

      const { recording: rec } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = rec;
      setRecording(true);
      setRecordSeconds(0);

      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => {
          if (s >= MAX_VOICE_SECONDS - 1) {
            stopRecording();
            return s;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setError(t.interact.micDenied);
    }
  };

  const stopRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setRecording(false);

    const rec = recordingRef.current;
    if (!rec) return;

    await rec.stopAndUnloadAsync();
    const uri = rec.getURI();
    recordingRef.current = null;

    if (uri) {
      await handleVoiceGenerate(uri, transcriptRef.current);
    }
  };

  const handleVoiceGenerate = async (uri: string, transcript: string) => {
    if (!slug || !sessionToken) return;
    setProcessing(true);
    setGenerating(true);

    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      const audioBase64 = await blobToBase64(blob);

      const result = await api.generate(slug, {
        sessionToken,
        inputType: 'voice',
        audioBase64,
        audioMimeType: blob.type || 'audio/webm',
        transcript: transcript || undefined,
      });

      setGenerationResult(result);
      router.push(`/event/${slug}/result`);
    } catch (err) {
      const message = err instanceof Error ? err.message : t.interact.generationFailed;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await enqueueOfflineItem({
          type: 'generation',
          payload: { slug, sessionToken, inputType: 'voice', transcript },
        });
        setError(t.interact.offlineSaved);
      } else {
        setError(message);
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleTextGenerate = async () => {
    if (!slug || !sessionToken || !prompt.trim()) return;
    setProcessing(true);
    setGenerating(true);

    try {
      const result = await api.generate(slug, {
        sessionToken,
        inputType: 'text',
        prompt: prompt.trim(),
      });

      setGenerationResult(result);
      router.push(`/event/${slug}/result`);
    } catch (err) {
      const message = err instanceof Error ? err.message : t.interact.generationFailed;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await enqueueOfflineItem({
          type: 'generation',
          payload: { slug, sessionToken, inputType: 'text', prompt },
        });
        setError(t.interact.offlineSaved);
      } else {
        setError(message);
      }
    } finally {
      setProcessing(false);
    }
  };


  if (processing) {
    return (
      <View style={styles.screen}>
        <AnimatedBackground />
        <ScreenContainer>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Heading subtitle={t.interact.generatingSubtitle}>{t.interact.generatingTitle}</Heading>
        </ScreenContainer>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AnimatedBackground />
      <LanguageSwitcher />
      <SafeAreaView style={styles.safe}>
        <ScreenContainer>
          <BrandBadge size="lg" />
          {mode === 'choose' && (
            <>
              <Heading subtitle={t.interact.chooseSubtitle}>{t.interact.chooseTitle}</Heading>
              <View style={styles.buttonGroup}>
                <Button title={t.interact.speak} onPress={() => setMode('speak')} size="xl" style={styles.fullButton} />
                <Button
                  title={t.interact.typePrompt}
                  onPress={() => setMode('type')}
                  variant="outline"
                  size="xl"
                  style={styles.fullButton}
                />
              </View>
            </>
          )}

          {mode === 'speak' && (
            <>
              <Heading subtitle={interpolate(t.interact.speakSubtitle, { seconds: MAX_VOICE_SECONDS })}>
                {t.interact.speakTitle}
              </Heading>
              <View style={styles.recordArea}>
                {recording && (
                  <>
                    <Text style={styles.timer}>
                      {recordSeconds}s / {MAX_VOICE_SECONDS}s
                    </Text>
                    {liveTranscript ? (
                      <Text style={[styles.transcript, isRTL && styles.rtlText]}>"{liveTranscript}"</Text>
                    ) : null}
                  </>
                )}
                <Button
                  title={recording ? t.interact.stopRecording : t.interact.startRecording}
                  onPress={recording ? stopRecording : startRecording}
                  size="xl"
                  variant={recording ? 'secondary' : 'primary'}
                  style={styles.fullButton}
                />
              </View>
              <Button title={t.common.back} onPress={() => setMode('choose')} variant="ghost" size="md" />
            </>
          )}

          {mode === 'type' && (
            <>
              <Heading subtitle={t.interact.typeSubtitle}>{t.interact.typeTitle}</Heading>
              <TextInput
                style={[styles.input, isRTL && styles.rtlInput]}
                placeholder={t.interact.placeholder}
                placeholderTextColor={COLORS.textMuted}
                value={prompt}
                onChangeText={(text) => setPrompt(text.slice(0, MAX_PROMPT_LENGTH))}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                textAlign={isRTL ? 'right' : 'left'}
              />
              <Text style={styles.counter}>
                {prompt.length} / {MAX_PROMPT_LENGTH}
              </Text>
              <Button
                title={t.common.generate}
                onPress={handleTextGenerate}
                disabled={prompt.trim().length < 3}
                size="xl"
                style={styles.fullButton}
              />
              <Button title={t.common.back} onPress={() => setMode('choose')} variant="ghost" size="md" />
            </>
          )}
        </ScreenContainer>
      </SafeAreaView>
    </View>
  );
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1] ?? '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safe: { flex: 1 },
  buttonGroup: { width: '100%', gap: 16, maxWidth: 360 },
  fullButton: { width: '100%' },
  recordArea: { alignItems: 'center', gap: 16, width: '100%' },
  timer: { fontSize: 32, color: COLORS.accent, fontWeight: '800', letterSpacing: 1 },
  transcript: {
    fontSize: 18,
    color: COLORS.text,
    textAlign: 'center',
    fontStyle: 'italic',
    paddingHorizontal: 20,
  },
  rtlText: { writingDirection: 'rtl' },
  input: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 22,
    color: COLORS.text,
    fontSize: 18,
    minHeight: 140,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  rtlInput: { writingDirection: 'rtl' },
  counter: { color: COLORS.textMuted, alignSelf: 'flex-end', fontSize: 14 },
});
