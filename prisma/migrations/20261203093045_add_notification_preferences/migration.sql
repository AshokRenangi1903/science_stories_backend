-- AlterTable
ALTER TABLE "User" ADD COLUMN     "dailyQuoteNotifications" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "inactiveReminderNotifications" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "newStoryNotifications" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notificationsEnabled" BOOLEAN NOT NULL DEFAULT true;
