-- DropForeignKey
ALTER TABLE "PremiumRedemption" DROP CONSTRAINT "PremiumRedemption_codeId_fkey";

-- DropForeignKey
ALTER TABLE "PremiumRedemption" DROP CONSTRAINT "PremiumRedemption_userId_fkey";

-- DropForeignKey
ALTER TABLE "Subscription" DROP CONSTRAINT "Subscription_userId_fkey";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "premiumUntil";

-- DropTable
DROP TABLE "PremiumCode";

-- DropTable
DROP TABLE "PremiumRedemption";

-- DropTable
DROP TABLE "PremiumSale";

-- DropTable
DROP TABLE "Subscription";

-- DropTable
DROP TABLE "WebhookEvent";

