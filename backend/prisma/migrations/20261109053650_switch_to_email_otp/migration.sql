/*
  Warnings:

  - You are about to drop the column `phoneNumber` on the `OTPVerification` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[email]` on the table `OTPVerification` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `email` to the `OTPVerification` table without a default value. This is not possible if the table is not empty.
  - Made the column `email` on table `User` required. This step will fail if there are existing NULL values in that column.

*/
-- DropIndex
DROP INDEX "OTPVerification_phoneNumber_key";

-- AlterTable
ALTER TABLE "OTPVerification" DROP COLUMN "phoneNumber",
ADD COLUMN     "email" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "phoneNumber" DROP NOT NULL,
ALTER COLUMN "email" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "OTPVerification_email_key" ON "OTPVerification"("email");
