const { Router } = require("express");

const authRouter = Router();
const authController = require("../controllers/auth.controller");

const { authenticationToken } = require("../middleware/auth.middleware");

authRouter.post("/send-otp", authController.sendOTP);
authRouter.post("/verify-otp", authController.verifyOTP);

// login & sign up

authRouter.post("/sign-up", authController.signup);
authRouter.post("/login", authController.login);
authRouter.get("/me", authenticationToken, authController.getMe);

authRouter.post("/refresh", authController.refreshAccessToken);

authRouter.post("/google", authController.googleLogin);

authRouter.post("/logout", authController.logOut);
module.exports = authRouter;
