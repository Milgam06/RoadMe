'use client';

import { memo, type ReactNode } from 'react';
import { ScrollView } from 'tamagui';
import { HeaderLayout } from './header.layout';

type IMainLayoutProps = {
  children: ReactNode;
};
export const MainLayout = memo(({ children }: IMainLayoutProps) => {
  return (
    <ScrollView width="fluid" minHeight="100vh" bg="roadmeBackground" showsVerticalScrollIndicator={false}>
      <HeaderLayout />
      {children}
    </ScrollView>
  );
});
