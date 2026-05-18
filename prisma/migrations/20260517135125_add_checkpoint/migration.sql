-- CreateTable
CREATE TABLE "IngestCheckpoint" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "lastItemId" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IngestCheckpoint_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "IngestCheckpoint_name_key" ON "IngestCheckpoint"("name");
