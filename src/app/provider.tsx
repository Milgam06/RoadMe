'use client';

import { ReactNode } from 'react';
import '@tamagui/core/reset.css';
import { TamaguiProvider } from 'tamagui';
import { config } from '@root/tamagui.config';

export default function Provider({ children }: { children: ReactNode }) {
  return (
    <TamaguiProvider config={config} defaultTheme="light">
      {children}
    </TamaguiProvider>
  );
}
