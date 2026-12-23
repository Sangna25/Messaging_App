const { Router } = require("express");
const { authenticationToken } = require("../middleware/auth.middleware");
const {
  sendMessage,
  getAllMessages,
  editMessage,

  deleteMessageController,
} = require("../controllers/message.controller");
const { getConnectionStatus } = require("../controllers/user.controller");

const messageRouter = Router();

messageRouter.use(authenticationToken);
messageRouter.post("/:conversationId", sendMessage);
messageRouter.get("/requests/status/:userId", getConnectionStatus);
messageRouter.get("/:conversationId", getAllMessages);
messageRouter.patch("/:messageId", editMessage);
messageRouter.delete("/:messageId", deleteMessageController);

module.exports = messageRouter;
