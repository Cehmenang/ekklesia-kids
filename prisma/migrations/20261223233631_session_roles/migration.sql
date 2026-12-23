-- CreateEnum
CREATE TYPE "SermonMode" AS ENUM ('PER_CLASS', 'SINGLE');

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "preacherId" TEXT,
ADD COLUMN     "sermonMode" "SermonMode" NOT NULL DEFAULT 'PER_CLASS',
ADD COLUMN     "worshipLeaderId" TEXT;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_worshipLeaderId_fkey" FOREIGN KEY ("worshipLeaderId") REFERENCES "Teacher"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_preacherId_fkey" FOREIGN KEY ("preacherId") REFERENCES "Teacher"("id") ON DELETE SET NULL ON UPDATE CASCADE;
