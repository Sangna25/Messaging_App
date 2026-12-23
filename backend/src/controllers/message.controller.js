const { prisma } = require("../config/prisma");

const {
  createMessage,
  updateMessage,
  deleteMessage,
} = require("../services/message.service");

const sendMessage = async (req, res) => {
  try {
    const { userId } = req.user;
    const { conversationId } = req.params;

    const message = await createMessage({
      userId,
      conversationId,
      data: req.body,
    });

    return res.status(201).json({
      message: "Message sent successfully.",
      data: message,
    });
  } catch (error) {
    console.error("Error sending message:", error);

    const statusCodes = {
      "Invalid conversation ID.": 400,
      "Invalid message data.": 400,
      "Conversation not found.": 404,
      "You are not a member of this conversation.": 403,
    };

    return res.status(statusCodes[error.message] || 500).json({
      message: statusCodes[error.message]
        ? error.message
        : "Internal server error while sending message.",
    });
  }
};

// get all messages inside the vonversation

const getAllMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { userId } = req.user;
    // validate id
    const parsedConversationId = Number(conversationId);
    if (!Number.isInteger(parsedConversationId) || parsedConversationId <= 0) {
      return res.status(400).json({
        message: "Invalid conversation ID.",
      });
    }
    // check conversation exists
    const conversation = await prisma.conversation.findUnique({
      where: {
        id: parsedConversationId,
      },
    });
    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    // check if sender is member
    const existingMember = await prisma.conversationMember.findUnique({
      where: {
        userId_conversationId: {
          userId: userId,
          conversationId: parsedConversationId,
        },
      },
    });
    if (!existingMember) {
      return res.status(403).json({
        message: "You are not a member of this conversation.",
      });
    }

    // fetch message

    const messages = await prisma.message.findMany({
      where: {
        conversationId: parsedConversationId,
      },
      select: {
        id: true,
        content: true,
        category: true,
        createdAt: true,
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true,
            photoUrl: true,
          },
        },
        receipts: {
          select: {
            userId: true,
            deliveredAt: true,
            readAt: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });
    if (messages.length === 0) {
      return res.status(200).json({
        message: "No messages found in this conversation.",
        data: [],
      });
    }

    return res.status(200).json({
      message: "Messages fetched successfully.",
      data: messages,
    });
  } catch (error) {
    console.error("Error fetching messages:", error);

    return res.status(500).json({
      message: "Internal server error while fetching messages.",
    });
  }
};

// edit message
// Users can edit their own messages, except messages linked to completed tasks.
// Only the message content and category can be edited through editMessage.
// If a Task record exists, its category cannot be changed away from Task.
// Editing task content does not modify task status or deadline.
// Frontend should display an "Edited" label when editedAt is set.

const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { userId } = req.user;

    const updatedMessage = await updateMessage({
      userId,
      messageId,
      data: req.body,
    });

    return res.status(200).json({
      message: "Message updated successfully.",
      data: updatedMessage,
    });
  } catch (error) {
    console.error("Edit message error:", error);

    const statusCode =
      error.message === "Message not found."
        ? 404
        : error.message === "You can only edit your own messages." ||
            error.message === "You are not a member of this conversation."
          ? 403
          : error.message === "Your account is no longer active."
            ? 401
            : 400;

    return res.status(statusCode).json({
      message: error.message,
    });
  }
};

// delete Message
const deleteMessageController = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { userId } = req.user;

    const result = await deleteMessage({
      userId,
      messageId,
    });
    return res.status(200).json({
      message: "Message deleted successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Error deleting message:", error);
    const statusCode =
      error.message === "Message not found."
        ? 404
        : error.message === "You can only delete your own messages."
          ? 403
          : 400;

    return res.status(statusCode).json({
      message: "Internal server error while deleting message.",
    });
  }
};
module.exports = {
  sendMessage,
  getAllMessages,
  editMessage,
  deleteMessageController,
};
