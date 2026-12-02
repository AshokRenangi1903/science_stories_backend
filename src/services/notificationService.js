import firebaseApp from "../config/firebaseAdmin.js";
import { getMessaging } from "firebase-admin/messaging";
import { prisma } from "../config/db.js";

const STUDENT_ROLES = ["STUDENT", "PREMIUM_STUDENT"];

const INVALID_TOKEN_CODES = [
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
];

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

const sendNotificationToUser = async ({
  userId,
  title,
  body,
  data = {},
  imageUrl,
}) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { fcmToken: true },
    });

    if (!user?.fcmToken) {
      return { success: false, reason: "No FCM token registered" };
    }

    await getMessaging(firebaseApp).send({
      token: user.fcmToken,
      notification: getNotificationPayload({ title, body, imageUrl }),
      data: formatData(data),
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
        where: {
          id: userId,
        },
        data: {
          fcmToken: null,
          fcmTokenUpdatedAt: null,
        },
      });
    }

    return { success: false, reason: error.message };
  }
};

const sendNotificationToAllStudents = async ({
  title,
  body,
  data = {},
  imageUrl,
}) => {
  try {
    const students = await prisma.user.findMany({
      where: {
        role: { in: STUDENT_ROLES },
        isActive: true,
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
        message: "No registered student devices found",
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
        data: formatData(data),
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

export { sendNotificationToAllStudents, sendNotificationToUser };
