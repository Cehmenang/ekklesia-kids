/*
  Warnings:

  - You are about to drop the column `serviceTypeId` on the `Session` table. All the data in the column will be lost.
  - You are about to drop the `ServiceType` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Session" DROP CONSTRAINT "Session_serviceTypeId_fkey";

-- DropIndex
DROP INDEX "Session_serviceTypeId_idx";

-- DropTable
DROP TABLE "ServiceType";

-- CreateEnum
CREATE TYPE "ServiceType" AS ENUM ('BIASA', 'PASKAH', 'NATAL', 'KEMERDEKAAN', 'GABUNGAN');

-- AlterTable
ALTER TABLE "Session" DROP COLUMN "serviceTypeId",
ADD COLUMN "serviceType" "ServiceType" NOT NULL DEFAULT 'BIASA';
