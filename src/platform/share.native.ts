import { useEffect } from 'react';
import { useShareIntent } from 'expo-share-intent';
import type { Shared } from './share';
export type { Shared } from './share';

export function useShared(on: (s: Shared) => void) {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntent({ resetOnBackground: true });
  useEffect(() => {
    if (!hasShareIntent) return;
    const f = shareIntent.files?.find(x => x.mimeType?.startsWith('video/'));
    const text = [shareIntent.webUrl, shareIntent.text].filter(Boolean).find(t => t) ?? undefined;
    if (f) on({ video: { uri: f.path.startsWith('/') ? `file://${f.path}` : f.path, mime: f.mimeType } });
    else if (text) on({ text });
    resetShareIntent();
  }, [hasShareIntent]);
}
