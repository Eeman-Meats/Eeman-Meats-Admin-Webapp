'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import Lenis from 'lenis';
import { FeedbackProvider } from './feedback';

export function Providers({ children }: Readonly<{ children: React.ReactNode }>) {
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lenis: Lenis | undefined;
    const updateMotion = () => {
      lenis?.destroy();
      lenis = undefined;
      if (!preference.matches) {
        lenis = new Lenis({ autoRaf: true, allowNestedScroll: true, lerp: 0.1 });
      }
    };
    updateMotion();
    preference.addEventListener('change', updateMotion);
    return () => {
      preference.removeEventListener('change', updateMotion);
      lenis?.destroy();
    };
  }, []);
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));
  return <QueryClientProvider client={client}><MotionConfig reducedMotion="user"><FeedbackProvider>{children}</FeedbackProvider></MotionConfig></QueryClientProvider>;
}
