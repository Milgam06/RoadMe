-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "DailyPlace" (
    "day" INTEGER NOT NULL,
    "placeId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "DailyPlace_pkey" PRIMARY KEY ("day","order")
);
