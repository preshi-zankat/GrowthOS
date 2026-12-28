import { Router } from "express";
import * as authController from "../controllers/user.controller.js"
import { requireAuth } from "../middleware/Auth.middleware.js";

const authRouter = Router();

/**
 * POST /api/auth/register
 */
authRouter.post("/register", authController.register)

/**
 * POST /api/auth/login
 */
authRouter.post("/login", authController.login)

/**
 * POST /api/auth/google
 */
authRouter.post("/google", authController.googleAuth)

/**
 * GET /api/auth/get-me
 */
authRouter.get("/get-me", requireAuth, authController.getMe)

/**
 * GET /api/auth/refresh-token
 */
authRouter.get("/refresh-token", authController.refreshToken)

/**
 * GET /api/auth/logout
 */
authRouter.get("/logout", authController.logout)

/**
 * GET /api/auth/logout-all
 */
authRouter.get("/logout-all", authController.logoutAll)

/**
 * POST /api/auth/verify-email
 */
authRouter.post("/verify-email", authController.verifyEmail)

/**
 * PATCH /api/auth/profile
 */
authRouter.patch("/profile", requireAuth, authController.updateProfile)

/**
 * PATCH /api/auth/settings
 */
authRouter.patch("/settings", requireAuth, authController.updateSettings)

export default authRouter;