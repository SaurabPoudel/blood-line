/*
  Warnings:

  - The values [FULFILLED,CANCELLED,EXPIRED] on the enum `RequestStatus` will be removed. If these variants are still used in the database, this will fail.
  - The primary key for the `BloodRequest` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `city` on the `BloodRequest` table. All the data in the column will be lost.
  - You are about to drop the column `expiresAt` on the `BloodRequest` table. All the data in the column will be lost.
  - You are about to drop the column `latitude` on the `BloodRequest` table. All the data in the column will be lost.
  - You are about to drop the column `longitude` on the `BloodRequest` table. All the data in the column will be lost.
  - You are about to drop the column `radiusMeters` on the `BloodRequest` table. All the data in the column will be lost.
  - You are about to drop the column `requestedAt` on the `BloodRequest` table. All the data in the column will be lost.
  - You are about to drop the column `units` on the `BloodRequest` table. All the data in the column will be lost.
  - The primary key for the `Hospital` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `city` on the `Hospital` table. All the data in the column will be lost.
  - The primary key for the `User` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `city` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `lastDonation` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `RequestAcceptance` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[email]` on the table `Hospital` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[email]` on the table `User` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `email` to the `Hospital` table without a default value. This is not possible if the table is not empty.
  - Added the required column `passwordHash` to the `Hospital` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Hospital` table without a default value. This is not possible if the table is not empty.
  - Made the column `phone` on table `Hospital` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `email` to the `User` table without a default value. This is not possible if the table is not empty.
  - Made the column `passwordHash` on table `User` required. This step will fail if there are existing NULL values in that column.

*/
-- CreateEnum
CREATE TYPE "ResponseStatus" AS ENUM ('ACCEPTED', 'REJECTED');

-- AlterEnum
BEGIN;
CREATE TYPE "RequestStatus_new" AS ENUM ('OPEN', 'CLOSED');
ALTER TABLE "public"."BloodRequest" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "BloodRequest" ALTER COLUMN "status" TYPE "RequestStatus_new" USING ("status"::text::"RequestStatus_new");
ALTER TYPE "RequestStatus" RENAME TO "RequestStatus_old";
ALTER TYPE "RequestStatus_new" RENAME TO "RequestStatus";
DROP TYPE "public"."RequestStatus_old";
ALTER TABLE "BloodRequest" ALTER COLUMN "status" SET DEFAULT 'OPEN';
COMMIT;

-- DropForeignKey
ALTER TABLE "BloodRequest" DROP CONSTRAINT "BloodRequest_hospitalId_fkey";

-- DropForeignKey
ALTER TABLE "RequestAcceptance" DROP CONSTRAINT "RequestAcceptance_requestId_fkey";

-- DropForeignKey
ALTER TABLE "RequestAcceptance" DROP CONSTRAINT "RequestAcceptance_userId_fkey";

-- DropIndex
DROP INDEX "BloodRequest_city_bloodGroup_idx";

-- DropIndex
DROP INDEX "User_city_bloodGroup_idx";

-- AlterTable
ALTER TABLE "BloodRequest" DROP CONSTRAINT "BloodRequest_pkey",
DROP COLUMN "city",
DROP COLUMN "expiresAt",
DROP COLUMN "latitude",
DROP COLUMN "longitude",
DROP COLUMN "radiusMeters",
DROP COLUMN "requestedAt",
DROP COLUMN "units",
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "radiusKm" DOUBLE PRECISION NOT NULL DEFAULT 10.0,
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "hospitalId" SET DATA TYPE TEXT,
ADD CONSTRAINT "BloodRequest_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "BloodRequest_id_seq";

-- AlterTable
ALTER TABLE "Hospital" DROP CONSTRAINT "Hospital_pkey",
DROP COLUMN "city",
ADD COLUMN     "email" TEXT NOT NULL,
ADD COLUMN     "passwordHash" TEXT NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "verified" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "phone" SET NOT NULL,
ADD CONSTRAINT "Hospital_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "Hospital_id_seq";

-- AlterTable
ALTER TABLE "User" DROP CONSTRAINT "User_pkey",
DROP COLUMN "city",
DROP COLUMN "lastDonation",
ADD COLUMN     "email" TEXT NOT NULL,
ADD COLUMN     "lastDonationDate" TIMESTAMP(3),
ADD COLUMN     "totalRequestsAccepted" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "totalRequestsReceived" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "passwordHash" SET NOT NULL,
ADD CONSTRAINT "User_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "User_id_seq";

-- DropTable
DROP TABLE "RequestAcceptance";

-- CreateTable
CREATE TABLE "BloodRequestResponse" (
    "id" TEXT NOT NULL,
    "bloodRequestId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "ResponseStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BloodRequestResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DonorHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "distanceKm" DOUBLE PRECISION NOT NULL,
    "daysSinceLastDonation" INTEGER NOT NULL,
    "requestHour" INTEGER NOT NULL,
    "requestDayOfWeek" INTEGER NOT NULL,
    "accepted" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DonorHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BloodRequestResponse_bloodRequestId_userId_key" ON "BloodRequestResponse"("bloodRequestId", "userId");

-- CreateIndex
CREATE INDEX "DonorHistory_userId_idx" ON "DonorHistory"("userId");

-- CreateIndex
CREATE INDEX "BloodRequest_bloodGroup_status_idx" ON "BloodRequest"("bloodGroup", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Hospital_email_key" ON "Hospital"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_bloodGroup_isFeasibleToGiveBlood_idx" ON "User"("bloodGroup", "isFeasibleToGiveBlood");

-- AddForeignKey
ALTER TABLE "BloodRequest" ADD CONSTRAINT "BloodRequest_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BloodRequestResponse" ADD CONSTRAINT "BloodRequestResponse_bloodRequestId_fkey" FOREIGN KEY ("bloodRequestId") REFERENCES "BloodRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BloodRequestResponse" ADD CONSTRAINT "BloodRequestResponse_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DonorHistory" ADD CONSTRAINT "DonorHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
