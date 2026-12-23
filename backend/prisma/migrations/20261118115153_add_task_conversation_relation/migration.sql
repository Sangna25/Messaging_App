/*
  Warnings:

  - Added the required column `conversationId` to the `Task` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "conversationId" INTEGER NOT NULL,
ADD COLUMN     "title" TEXT NOT NULL DEFAULT 'Untitled';

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
