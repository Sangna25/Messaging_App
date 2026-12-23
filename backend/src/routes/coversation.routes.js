const { Router } = require("express");
const { authenticationToken } = require("../middleware/auth.middleware");
const {
  createPrivateConversation,
  createGroupConversations,
  joinGroup,
  getAllConversations,
  updateGroupName,
  regenerateInviteCode,
  leaveGroup,
  transferAdmin,
  deleteGroup,
  getConversationsByCategory,
} = require("../controllers/conversation.controller");
const { uploadedProfilePhoto } = require("../middleware/upload.middleware");

const conversationRouter = Router();

conversationRouter.use(authenticationToken);

// private
conversationRouter.post("/private/:userId", createPrivateConversation);
// group
conversationRouter.post(
  "/group",
  uploadedProfilePhoto,
  createGroupConversations,
);
// join group
conversationRouter.post("/join", joinGroup);
// all chats
conversationRouter.get("/", getAllConversations);

// by category
conversationRouter.get("/category", getConversationsByCategory);

// update grp name
conversationRouter.patch(
  "/:conversationId/name",
  uploadedProfilePhoto,
  updateGroupName,
);

// invite code
conversationRouter.patch("/:conversationId/invite-code", regenerateInviteCode);

// delete membership
conversationRouter.delete("/:conversationId/leave", leaveGroup);

// transfer admin rights
conversationRouter.patch("/:conversationId/admin", transferAdmin);
// delete Group by admin
conversationRouter.delete("/:conversationId", deleteGroup);
module.exports = conversationRouter;
