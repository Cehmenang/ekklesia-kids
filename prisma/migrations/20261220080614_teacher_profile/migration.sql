-- AlterTable
ALTER TABLE "Teacher" ADD COLUMN     "birthDate" DATE,
ADD COLUMN     "gender" "Gender",
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "nickname" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "photoPublicId" TEXT,
ADD COLUMN     "photoUrl" TEXT;
