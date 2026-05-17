-- CreateTable
CREATE TABLE "HnItem" (
    "id" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "by" TEXT,
    "time" TIMESTAMP(3),
    "text" TEXT,
    "url" TEXT,
    "title" TEXT,
    "score" INTEGER,
    "kids" INTEGER[],
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rawJson" JSONB NOT NULL,

    CONSTRAINT "HnItem_pkey" PRIMARY KEY ("id")
);
