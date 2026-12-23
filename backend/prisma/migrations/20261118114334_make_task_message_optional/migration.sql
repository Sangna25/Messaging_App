-- DropForeignKey
ALTER TABLE "Task" DROP CONSTRAINT "Task_messageId_fkey";

-- AlterTable
ALTER TABLE "Task" ALTER COLUMN "messageId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE SET NULL ON UPDATE CASCADE;
