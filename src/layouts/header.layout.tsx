'use client';

import { faArrowTrendUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { memo } from 'react';
import { getTokens, YStack, XStack, Text } from 'tamagui';

export const HeaderLayout = memo(() => {
  const logoColor = getTokens().color.roadmeBackground.variable;

  return (
    <XStack
      width="fluid"
      items="center"
      px="x4"
      py="x2"
      gap="x3"
      borderBottomWidth={1}
      borderBottomColor="roadmeBorder">
      <YStack width={40} height={40} borderRadius={12} bg="roadmePrimary" items="center" justify="center">
        <FontAwesomeIcon icon={faArrowTrendUp} color={logoColor} />
      </YStack>
      <Text fontSize="fx8" fontWeight="700" color="roadmeForeground" cursor="default">
        RoadMe<Text color="roadmeAccent">.</Text>
      </Text>
    </XStack>
  );
});
