import cron from "node-cron";
import { prisma } from "../config/db.js";
import {
  sendNotificationToAllStudents,
  sendNotificationToUser,
} from "./notificationService.js";

const TIME_ZONE = "Asia/Kolkata";
const INACTIVE_DAYS = 7;

// Different messages can be rotated for the two daily notifications.
const MORNING_MESSAGES = [
  {
    title: "Good Morning! ☀️",
    body: "A new day is a new opportunity to discover something amazing. Keep learning!",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "Every great discovery begins with a question. What will you discover today?",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "Take a little time today to explore the wonders of science.",
  },
];

const EVENING_MESSAGES = [
  {
    title: "Good Evening! 🌟",
    body: "Every day you learn something new is a day well spent. Keep exploring!",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "Spend a few minutes discovering something fascinating today.",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "Small discoveries today can inspire big ideas tomorrow.",
  },
];

const getRandomMessage = (messages) =>
  messages[Math.floor(Math.random() * messages.length)];

const sendDailyMotivation = async (period) => {
  try {
    const message =
      period === "morning"
        ? getRandomMessage(MORNING_MESSAGES)
        : getRandomMessage(EVENING_MESSAGES);

    const result = await sendNotificationToAllStudents({
      ...message,
      data: {
        type: "daily_motivation",
        period,
      },
    });

    console.log(`${period} motivation notification result:`, result);
  } catch (error) {
    console.error(`${period} motivation notification error:`, error);
  }
};

const sendInactiveReminders = async () => {
  try {
    const cutoffDate = new Date(
      Date.now() - INACTIVE_DAYS * 24 * 60 * 60 * 1000,
    );

    const inactiveStudents = await prisma.user.findMany({
      where: {
        role: { in: ["STUDENT", "PREMIUM_STUDENT"] },
        isActive: true,
        fcmToken: { not: null },
        lastActiveAt: {
          lte: cutoffDate,
        },
      },
      select: {
        id: true,
        lastActiveAt: true,
      },
    });

    console.log(
      `Found ${inactiveStudents.length} students eligible for inactive reminders.`,
    );

    for (const student of inactiveStudents) {
      const result = await sendNotificationToUser({
        userId: student.id,
        title: "We Miss You! 👋",
        body: "There are more fascinating science stories waiting for you. Come back and explore!",
        data: {
          type: "inactive_reminder",
        },
      });

      if (result.success) {
        // Reuse lastActiveAt as the reminder cooldown timestamp.
        // This prevents another reminder for the next seven days.
        await prisma.user.updateMany({
          where: {
            id: student.id,
            lastActiveAt: student.lastActiveAt,
          },
          data: {
            lastActiveAt: new Date(),
          },
        });

        console.log(`Inactive reminder sent to user ${student.id}`);
      } else {
        console.log(
          `Inactive reminder not sent to user ${student.id}:`,
          result.reason,
        );
      }
    }
  } catch (error) {
    console.error("Inactive reminder job failed:", error);
  }
};

let jobsStarted = false;

const startNotificationJobs = () => {
  if (jobsStarted) {
    console.log("Notification jobs are already running.");
    return;
  }

  jobsStarted = true;

  // Every day at 7:00 AM IST.
  cron.schedule("0 7 * * *", () => sendDailyMotivation("morning"), {
    timezone: TIME_ZONE,
  });

  // Every day at 5:00 PM IST.
  cron.schedule("0 17 * * *", () => sendDailyMotivation("evening"), {
    timezone: TIME_ZONE,
  });

  // Check inactive students every day at 10:00 AM IST.
  cron.schedule("0 10 * * *", sendInactiveReminders, { timezone: TIME_ZONE });

  console.log("Notification jobs started (Asia/Kolkata).");
};

export { startNotificationJobs };
