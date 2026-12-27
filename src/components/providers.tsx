'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { FeedbackProvider } from './feedback';

export function Providers({ children }: Readonly<{ children: React.ReactNode }>) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));
  return <QueryClientProvider client={client}><MotionConfig reducedMotion="user"><FeedbackProvider>{children}</FeedbackProvider></MotionConfig></QueryClientProvider>;
}
