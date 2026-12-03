import { prisma } from "../config/db.js";

// Register or update the current user's FCM token
const registerFCMToken = async (req, res) => {
  try {
    const { fcmToken } = req.body;

    if (
      typeof fcmToken !== "string" ||
      !fcmToken.trim() ||
      fcmToken.length > 4096
    ) {
      return res.status(400).json({
        status: "error",
        message: "A valid FCM token is required",
      });
    }

    const token = fcmToken.trim();

    await prisma.$transaction(async (tx) => {
      // Ensure this token is not assigned to another user.
      await tx.user.updateMany({
        where: {
          fcmToken: token,
          id: { not: req.user.id },
        },
        data: {
          fcmToken: null,
          fcmTokenUpdatedAt: null,
        },
      });

      // Assign the token to the authenticated user.
      await tx.user.update({
        where: { id: req.user.id },
        data: {
          fcmToken: token,
          fcmTokenUpdatedAt: new Date(),
        },
      });
    });

    return res.status(200).json({
      status: "success",
      message: "FCM token registered successfully",
    });
  } catch (error) {
    console.error("registerFCMToken error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to register notification token",
    });
  }
};

// Remove the current user's FCM token
const removeFCMToken = async (req, res) => {
  try {
    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        fcmToken: null,
        fcmTokenUpdatedAt: null,
      },
    });

    return res.status(200).json({
      status: "success",
      message: "FCM token removed successfully",
    });
  } catch (error) {
    console.error("removeFCMToken error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to remove notification token",
    });
  }
};

const getNotificationPreferences = async (req, res) => {
  try {
    const preferences = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        notificationsEnabled: true,
        newStoryNotifications: true,
        dailyQuoteNotifications: true,
        inactiveReminderNotifications: true,
      },
    });

    if (!preferences) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    return res.status(200).json({
      status: "success",
      data: preferences,
    });
  } catch (error) {
    console.error("getNotificationPreferences error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to fetch notification preferences",
    });
  }
};

const updateNotificationPreferences = async (req, res) => {
  try {
    const {
      notificationsEnabled,
      newStoryNotifications,
      dailyQuoteNotifications,
      inactiveReminderNotifications,
    } = req.body;

    const fields = {
      notificationsEnabled,
      newStoryNotifications,
      dailyQuoteNotifications,
      inactiveReminderNotifications,
    };

    // Validate supplied fields.
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined && typeof value !== "boolean") {
        return res.status(400).json({
          status: "error",
          message: `${key} must be a boolean`,
        });
      }
    }

    const updateData = Object.fromEntries(
      Object.entries(fields).filter(([, value]) => value !== undefined),
    );

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        status: "error",
        message: "At least one preference must be provided",
      });
    }

    const preferences = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      select: {
        notificationsEnabled: true,
        newStoryNotifications: true,
        dailyQuoteNotifications: true,
        inactiveReminderNotifications: true,
      },
    });

    return res.status(200).json({
      status: "success",
      message: "Notification preferences updated successfully",
      data: preferences,
    });
  } catch (error) {
    console.error("updateNotificationPreferences error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to update notification preferences",
    });
  }
};

export {
  registerFCMToken,
  removeFCMToken,
  getNotificationPreferences,
  updateNotificationPreferences,
};
