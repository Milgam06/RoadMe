'use client';

import { memo } from 'react';
import { Text, YStack } from 'tamagui';

export const InitialScreen = memo(() => {
  return (
    <YStack width="fluid" justify="center" items="center">
      <Text>Initial Screen</Text>
    </YStack>
  );
});
