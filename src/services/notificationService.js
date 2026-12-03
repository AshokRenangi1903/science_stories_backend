import firebaseApp from "../config/firebaseAdmin.js";
import { getMessaging } from "firebase-admin/messaging";
import { prisma } from "../config/db.js";

const STUDENT_ROLES = ["STUDENT", "PREMIUM_STUDENT"];

const INVALID_TOKEN_CODES = [
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
];

// Maps each notification type to its corresponding database preference.
const NOTIFICATION_PREFERENCES = {
  new_story: "newStoryNotifications",
  daily_quote: "dailyQuoteNotifications",
  inactive_reminder: "inactiveReminderNotifications",
};

const getPreferenceField = (notificationType) => {
  const field = NOTIFICATION_PREFERENCES[notificationType];

  if (!field) {
    throw new Error(`Invalid notification type: ${notificationType}`);
  }

  return field;
};

const formatData = (data = {}) =>
  Object.fromEntries(
    Object.entries(data)
      .filter(([, value]) => value !== undefined && value !== null)
      .map(([key, value]) => [key, String(value)]),
  );

const getNotificationPayload = ({ title, body, imageUrl }) => ({
  title,
  body,
  ...(imageUrl ? { imageUrl } : {}),
});

// Send a notification to one user, respecting their preferences.
const sendNotificationToUser = async ({
  userId,
  title,
  body,
  notificationType,
  data = {},
  imageUrl,
}) => {
  try {
    const preferenceField = getPreferenceField(notificationType);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        fcmToken: true,
        notificationsEnabled: true,
        [preferenceField]: true,
      },
    });

    if (!user) {
      return { success: false, reason: "User not found" };
    }

    if (!user.notificationsEnabled || !user[preferenceField]) {
      return {
        success: true,
        skipped: true,
        reason: "Notification disabled by user",
      };
    }

    if (!user.fcmToken) {
      return { success: false, reason: "No FCM token registered" };
    }

    await getMessaging(firebaseApp).send({
      token: user.fcmToken,
      notification: getNotificationPayload({ title, body, imageUrl }),
      data: formatData({ ...data, notificationType }),
      android: {
        priority: "high",
        notification: {
          channelId: "science_stories_notifications",
          ...(imageUrl ? { imageUrl } : {}),
        },
      },
      webpush: {
        headers: {
          Urgency: "high",
        },
        notification: {
          ...(imageUrl ? { image: imageUrl } : {}),
        },
      },
    });

    return { success: true };
  } catch (error) {
    console.error("Notification sending failed:", error);

    if (INVALID_TOKEN_CODES.includes(error.code)) {
      await prisma.user.updateMany({
        where: { id: userId },
        data: {
          fcmToken: null,
          fcmTokenUpdatedAt: null,
        },
      });
    }

    return { success: false, reason: error.message };
  }
};

// Send a notification to all eligible students.
const sendNotificationToAllStudents = async ({
  title,
  body,
  notificationType,
  data = {},
  imageUrl,
}) => {
  try {
    const preferenceField = getPreferenceField(notificationType);

    const students = await prisma.user.findMany({
      where: {
        role: { in: STUDENT_ROLES },
        isActive: true,
        notificationsEnabled: true,
        [preferenceField]: true,
        fcmToken: { not: null },
      },
      select: {
        id: true,
        fcmToken: true,
      },
    });

    const validStudents = students.filter((student) => student.fcmToken);

    if (validStudents.length === 0) {
      return {
        success: true,
        sent: 0,
        failed: 0,
        message: "No eligible student devices found",
      };
    }

    let sent = 0;
    let failed = 0;
    const invalidTokens = [];

    // Firebase multicast supports up to 500 tokens per request.
    for (let i = 0; i < validStudents.length; i += 500) {
      const batch = validStudents.slice(i, i + 500);
      const tokens = batch.map((student) => student.fcmToken);

      const response = await getMessaging(firebaseApp).sendEachForMulticast({
        tokens,
        notification: getNotificationPayload({ title, body, imageUrl }),
        data: formatData({ ...data, notificationType }),
        android: {
          priority: "high",
          notification: {
            channelId: "science_stories_notifications",
            ...(imageUrl ? { imageUrl } : {}),
          },
        },
        webpush: {
          headers: {
            Urgency: "high",
          },
          notification: {
            ...(imageUrl ? { image: imageUrl } : {}),
          },
        },
      });

      sent += response.successCount;
      failed += response.failureCount;

      response.responses.forEach((result, index) => {
        if (
          !result.success &&
          INVALID_TOKEN_CODES.includes(result.error?.code)
        ) {
          invalidTokens.push(tokens[index]);
        }
      });
    }

    if (invalidTokens.length > 0) {
      await prisma.user.updateMany({
        where: {
          fcmToken: { in: invalidTokens },
        },
        data: {
          fcmToken: null,
          fcmTokenUpdatedAt: null,
        },
      });
    }

    return { success: true, sent, failed };
  } catch (error) {
    console.error("Bulk notification sending failed:", error);

    return {
      success: false,
      sent: 0,
      failed: 0,
      reason: error.message,
    };
  }
};

const sendRandomNotificationToAllStudents = async ({
  messages,
  notificationType,
  data = {},
  imageUrl,
}) => {
  try {
    if (!Array.isArray(messages) || messages.length === 0) {
      throw new Error("No notification messages provided");
    }

    const preferenceField = getPreferenceField(notificationType);

    const students = await prisma.user.findMany({
      where: {
        role: { in: STUDENT_ROLES },
        isActive: true,
        notificationsEnabled: true,
        [preferenceField]: true,
        fcmToken: { not: null },
      },
      select: {
        id: true,
        fcmToken: true,
      },
    });

    if (students.length === 0) {
      return {
        success: true,
        sent: 0,
        failed: 0,
        message: "No eligible students found",
      };
    }

    // Assign a random message to each student.
    const messageGroups = new Map();

    for (const student of students) {
      const message = messages[Math.floor(Math.random() * messages.length)];

      const selectedImageUrl = imageUrl ?? message.imageUrl;

      // Group students receiving the same message.
      const key = JSON.stringify({
        title: message.title,
        body: message.body,
        imageUrl: selectedImageUrl,
      });

      if (!messageGroups.has(key)) {
        messageGroups.set(key, {
          message,
          imageUrl: selectedImageUrl,
          tokens: [],
        });
      }

      messageGroups.get(key).tokens.push(student.fcmToken);
    }

    let sent = 0;
    let failed = 0;
    const invalidTokens = [];

    // Send each message group in batches of 500.
    for (const group of messageGroups.values()) {
      for (let i = 0; i < group.tokens.length; i += 500) {
        const tokens = group.tokens.slice(i, i + 500);

        const response = await getMessaging(firebaseApp).sendEachForMulticast({
          tokens,
          notification: getNotificationPayload({
            title: group.message.title,
            body: group.message.body,
            imageUrl: group.imageUrl,
          }),
          data: formatData({
            ...data,
            notificationType,
          }),
          android: {
            priority: "high",
            notification: {
              channelId: "science_stories_notifications",
              ...(group.imageUrl ? { imageUrl: group.imageUrl } : {}),
            },
          },
          webpush: {
            headers: {
              Urgency: "high",
            },
            notification: {
              ...(group.imageUrl ? { image: group.imageUrl } : {}),
            },
          },
        });

        sent += response.successCount;
        failed += response.failureCount;

        response.responses.forEach((result, index) => {
          if (
            !result.success &&
            INVALID_TOKEN_CODES.includes(result.error?.code)
          ) {
            invalidTokens.push(tokens[index]);
          }
        });
      }
    }

    // Remove invalid FCM tokens.
    if (invalidTokens.length > 0) {
      await prisma.user.updateMany({
        where: {
          fcmToken: { in: invalidTokens },
        },
        data: {
          fcmToken: null,
          fcmTokenUpdatedAt: null,
        },
      });
    }

    return {
      success: true,
      totalEligible: students.length,
      sent,
      failed,
      messageGroups: messageGroups.size,
    };
  } catch (error) {
    console.error("Random notification sending failed:", error);

    return {
      success: false,
      sent: 0,
      failed: 0,
      reason: error.message,
    };
  }
};

export {
  sendNotificationToAllStudents,
  sendNotificationToUser,
  sendRandomNotificationToAllStudents,
};
