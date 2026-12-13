This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Neon / Prisma

서버 전용 환경변수는 프로젝트 루트의 `.env.local`에 설정합니다.
`.env.example`의 `DATABASE_URL`을 기존 Neon 프로젝트/브랜치의 pooled URL로 교체하세요.
실제 URL을 커밋하거나 `NEXT_PUBLIC_` 변수로 노출하지 마세요.

- `yarn install`: 의존성 설치 후 Prisma Client 자동 생성
- `yarn db:generate`: 모델 없는 기본 스키마에서 Prisma Client 생성
- `yarn db:check`: Next.js와 같은 환경변수 로딩 및 서버 Client로 `SELECT 1` 검증
- 서버 코드는 `@/libs/prisma.lib`에서 `prisma`를 직접 import합니다. 클라이언트 공용 barrel에는 export하지 않습니다.

검증 명령은 기본적으로 development 환경을 사용합니다. production 환경은 `NODE_ENV=production`으로 실행하세요.
이 설정은 Node.js 서버용이며 테이블, 마이그레이션, 배포 설정을 포함하지 않습니다.
