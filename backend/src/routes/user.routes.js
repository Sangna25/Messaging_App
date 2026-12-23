const express = require("express");
const { authenticationToken } = require("../middleware/auth.middleware");
const {
  getMyProfile,
  updateMyProfile,
  searchUsers,
  getUserProfile,
  sendConnectionRequest,
  getReceivedRequests,
  getSentRequests,
  acceptRequests,
  rejectRequests,
  cancelRequests,
  deleteAccount,
  getConnectionStatus,
  updateProfilePhoto,
} = require("../controllers/user.controller");
const { uploadedProfilePhoto } = require("../middleware/upload.middleware");
const userRouter = express.Router();

userRouter.use(authenticationToken);

// Profile routes
userRouter.post("/me", getMyProfile); // get profile info
userRouter.patch("/me", updateMyProfile); // update profile info
userRouter.patch("/me/photo", uploadedProfilePhoto, updateProfilePhoto);
userRouter.get("/search", searchUsers);

// connection requests
userRouter.post("/requests/:userId", sendConnectionRequest);
userRouter.get("/requests/received", getReceivedRequests);
userRouter.get("/requests/sent", getSentRequests);
userRouter.get("/requests/status/:userId", getConnectionStatus);
// user's profile
userRouter.get("/:id", getUserProfile);
userRouter.patch("/requests/:requestId/accept", acceptRequests);
userRouter.patch("/requests/:requestId/reject", rejectRequests);
userRouter.delete("/requests/:requestId", cancelRequests);
userRouter.delete("/me", deleteAccount);

module.exports = userRouter;
