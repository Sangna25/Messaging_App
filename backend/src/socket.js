const {
  createMessage,
  updateMessage,
  deleteMessage,
} = require("./services/message.service");
const jwt = require("jsonwebtoken");
const { prisma } = require("./config/prisma");

function initializeSocket(io) {
  // Authenticate socket connection
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error("Access token required."));
      }

      const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

      const user = await prisma.user.findUnique({
        where: {
          id: decoded.userId,
        },
        select: {
          id: true,
          isDeleted: true,
        },
      });

      if (!user || user.isDeleted) {
        return next(new Error("Unauthorized user."));
      }

      socket.user = {
        userId: decoded.userId,
      };

      next();
    } catch (error) {
      next(new Error("Invalid or expired access token."));
    }
  });

  // When a new client connects
  io.on("connection", (socket) => {
    console.log("Connection ID:", socket.id);
    console.log("Authenticated user:", socket.user.userId);

    // Check for messages that arrived while the user was offline
    (async () => {
      try {
        const pendingReceipts = await prisma.messageReceipt.findMany({
          where: {
            userId: socket.user.userId,
            deliveredAt: null,
          },
          select: {
            messageId: true,
            message: {
              select: {
                conversationId: true,
              },
            },
          },
        });

        pendingReceipts.forEach((receipt) => {
          socket.emit("messageAvailable", {
            messageId: receipt.messageId,
            conversationId: receipt.message.conversationId,
          });
        });
      } catch (error) {
        console.error("Pending delivery check failed:", error);
      }
    })();
    // Keep all connections of this user in one room
    socket.join(`user_${socket.user.userId}`);
    console.log("Joined personal room:", `user_${socket.user.userId}`);
    // When user opens a conversation
    socket.on("joinConversation", async (conversationId) => {
      try {
        const userId = socket.user.userId;
        const id = Number(conversationId);

        const membership = await prisma.conversationMember.findUnique({
          where: {
            userId_conversationId: {
              userId,
              conversationId: id,
            },
          },
        });

        if (!membership) return;

        socket.join(`conversation_${id}`);
        console.log(`User ${userId} joined conversation ${id}`);
        // Mark this user's messages as read

        // find unread on joining conversation
        // this will work when user was not here initially and then joined the grp
        const unreadReceipts = await prisma.messageReceipt.findMany({
          where: {
            userId,
            readAt: null,
            message: {
              conversationId: id,
            },
          },
          select: {
            messageId: true,
            deliveredAt: true,
            message: {
              select: {
                senderId: true,
              },
            },
          },
        });

        // mark each msg as read

        for (const receipt of unreadReceipts) {
          const readAt = new Date();
          const deliveredAt = receipt.deliveredAt || readAt;
          const updated = await prisma.messageReceipt.updateMany({
            where: {
              messageId: receipt.messageId,
              userId,
              readAt: null,
            },
            data: {
              deliveredAt,
              readAt,
            },
          });

          if (updated.count === 0) continue;

          // give the update
          io.to(`user_${receipt.message.senderId}`).emit("receiptUpdated", {
            messageId: receipt.messageId,
            userId,
            status: "read",
            deliveredAt,
            readAt,
          });
        }
      } catch (error) {
        console.error("Join conversation error:", error);
      }
    });
    //Problem: When you switch from Conversation A to Conversation B, your socket remains in A's room. That means it can still receive messages from A.

    // Solution: Tell the backend to remove your socket from the previous room.
    socket.on("leaveConversation", (conversationId) => {
      const id = Number(conversationId);

      if (!Number.isInteger(id) || id <= 0) return;

      socket.leave(`conversation_${id}`);

      console.log(`User ${socket.user.userId} left conversation ${id}`);
    });
    // When user sends a message
    socket.on("sendMessage", async (data) => {
      try {
        const userId = socket.user.userId;
        const { conversationId } = data;
        // Verify account is still active
        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: { isDeleted: true },
        });

        if (!user || user.isDeleted) {
          socket.emit("messageError", "Your account is no longer active.");
          socket.disconnect(true);
          return;
        }
        const message = await createMessage({
          userId,
          conversationId,
          data,
        });

        io.to(`conversation_${Number(conversationId)}`).emit(
          "newMessage",
          message,
        );
        // Notify every recipient, even if they aren't viewing this conversation
        message.receipts.forEach((receipt) => {
          io.to(`user_${receipt.userId}`).emit("messageAvailable", {
            messageId: message.id,
            conversationId: message.conversationId,
          });
        });
      } catch (error) {
        socket.emit("messageError", error.message);
        console.error("Send message error:", error);
      }
    });

    // When a client edits a message
    socket.on("editMessage", async (data) => {
      try {
        const userId = socket.user.userId;
        const { messageId, content, category, deadline } = data;

        const updatedMessage = await updateMessage({
          userId,
          messageId,
          data: { content, category, deadline },
        });

        io.to(`conversation_${updatedMessage.conversationId}`).emit(
          "messageUpdated",
          updatedMessage,
        );
        const members = await prisma.conversationMember.findMany({
          where: { conversationId: updatedMessage.conversationId },
          select: { userId: true },
        });

        members.forEach(({ userId }) => {
          io.to(`user_${userId}`).emit("inboxConversationUpdated", {
            conversationId: updatedMessage.conversationId,
          });
        });
      } catch (error) {
        console.error("Edit message socket error:", error);

        socket.emit("messageUpdateError", {
          message: error.message,
        });
      }
    });
    // When a client deletes a message
    socket.on("deleteMessage", async (messageId) => {
      try {
        const userId = socket.user.userId;

        const result = await deleteMessage({
          userId,
          messageId,
        });

        io.to(`conversation_${result.conversationId}`).emit(
          "messageDeleted",
          result.messageId,
        );
        const members = await prisma.conversationMember.findMany({
          where: { conversationId: result.conversationId },
          select: { userId: true },
        });

        members.forEach(({ userId }) => {
          io.to(`user_${userId}`).emit("inboxConversationUpdated", {
            conversationId: result.conversationId,
          });
        });
      } catch (error) {
        console.error("Delete message socket error:", error);

        socket.emit("messageDeleteError", {
          message: error.message,
        });
      }
    });
    socket.on("messageDelivered", async (messageId) => {
      try {
        const userId = socket.user.userId;
        const id = Number(messageId);

        if (!Number.isInteger(id) || id <= 0) return;
        const deliveredAt = new Date();
        const receipt = await prisma.messageReceipt.updateMany({
          where: {
            messageId: id,
            userId,
            deliveredAt: null,
          },
          data: {
            deliveredAt,
          },
        });

        if (receipt.count === 0) return;

        const message = await prisma.message.findUnique({
          where: { id },
          select: { senderId: true },
        });

        if (!message) return;

        io.to(`user_${message.senderId}`).emit("receiptUpdated", {
          messageId: id,
          userId,
          status: "delivered",
          deliveredAt,
        });
      } catch (error) {
        console.error("Message delivery error:", error);
      }
    });
    // when user already inside the conversation
    socket.on("messageRead", async (messageId) => {
      try {
        const userId = socket.user.userId;
        const id = Number(messageId);

        if (!Number.isInteger(id) || id <= 0) return;

        // Find this user's receipt for the message
        const receipt = await prisma.messageReceipt.findUnique({
          where: {
            messageId_userId: {
              messageId: id,
              userId,
            },
          },
          select: {
            deliveredAt: true,
            readAt: true,
            message: {
              select: { senderId: true, conversationId: true },
            },
          },
        });

        // No receipt, or already read
        if (!receipt || receipt.readAt) return;
        if (
          !socket.rooms.has(`conversation_${receipt.message.conversationId}`)
        ) {
          return;
        }
        const readAt = new Date();
        const deliveredAt = receipt.deliveredAt || readAt;

        // Mark as delivered and read
        const updated = await prisma.messageReceipt.updateMany({
          where: {
            messageId: id,
            userId,
            readAt: null,
          },
          data: {
            deliveredAt,
            readAt,
          },
        });

        if (updated.count === 0) return;

        // Notify the sender
        io.to(`user_${receipt.message.senderId}`).emit("receiptUpdated", {
          messageId: id,
          userId,
          status: "read",
          deliveredAt,
          readAt,
        });
      } catch (error) {
        console.error("Message read error:", error);
      }
    });
    // When a client disconnects
    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });
}

module.exports = initializeSocket;
