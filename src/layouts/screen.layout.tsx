'use client';

import { memo, ReactNode } from 'react';
import { YStack } from 'tamagui';

type IScreenLayoutProps = {
  children: ReactNode;
};

export const ScreenLayout: React.FC<IScreenLayoutProps> = memo(({ children }) => {
  return (
    <YStack width="fluid" justify="center" items="center" bg="roadmeSoft">
      {children}
    </YStack>
  );
});
