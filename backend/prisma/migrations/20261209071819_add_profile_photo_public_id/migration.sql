/*
  Warnings:

  - A unique constraint covering the columns `[userId,conversationId]` on the table `TaskGroup` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "User" ADD COLUMN     "photoPublicId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "TaskGroup_userId_conversationId_key" ON "TaskGroup"("userId", "conversationId");
