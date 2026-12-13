import { Metadata } from 'next';
import localFont from 'next/font/local';
import Provider from './provider';
import { MainLayout } from '@/layouts';
import { config } from '@fortawesome/fontawesome-svg-core';
import '@fortawesome/fontawesome-svg-core/styles.css';

config.autoAddCss = false;

const pretendard = localFont({
  src: './fonts/PretendardVariable.woff2',
  display: 'swap',
  weight: '45 920',
  variable: '--font-pretendard',
});

export const metadata: Metadata = {
  title: 'RoadMe',
  description: 'The RoadMap that you can create your own journey with',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className={pretendard.variable}>
      <body className={pretendard.className} style={{ margin: 0, backgroundColor: 'var(--roadmeBackground)' }}>
        <Provider>
          <MainLayout>{children}</MainLayout>
        </Provider>
      </body>
    </html>
  );
}
