-- AlterTable
ALTER TABLE "User" ADD COLUMN     "showOnLeaderboard" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "Race" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "prizes" INTEGER[],
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Race_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PremiumCode" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "days" INTEGER NOT NULL,
    "maxUses" INTEGER NOT NULL DEFAULT 1,
    "uses" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PremiumCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PremiumRedemption" (
    "id" TEXT NOT NULL,
    "codeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PremiumRedemption_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Race_startsAt_endsAt_idx" ON "Race"("startsAt", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "PremiumCode_code_key" ON "PremiumCode"("code");

-- CreateIndex
CREATE UNIQUE INDEX "PremiumRedemption_codeId_userId_key" ON "PremiumRedemption"("codeId", "userId");

-- AddForeignKey
ALTER TABLE "PremiumRedemption" ADD CONSTRAINT "PremiumRedemption_codeId_fkey" FOREIGN KEY ("codeId") REFERENCES "PremiumCode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PremiumRedemption" ADD CONSTRAINT "PremiumRedemption_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

