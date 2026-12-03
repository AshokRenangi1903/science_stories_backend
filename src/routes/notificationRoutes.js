import express from "express";

import {
  registerFCMToken,
  removeFCMToken,
  getNotificationPreferences,
  updateNotificationPreferences,
} from "../controllers/notificationController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

// FCM token management
router.post("/registerFCMToken", authMiddleware, registerFCMToken);
router.delete("/removeFCMToken", authMiddleware, removeFCMToken);

// Notification preferences
router.get("/preferences", authMiddleware, getNotificationPreferences);
router.put("/preferences", authMiddleware, updateNotificationPreferences);

export default router;
