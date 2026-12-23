const { prisma } = require("../config/prisma");
const messageSchema = require("../validators/message.validator");

const createMessage = async ({ userId, conversationId, data }) => {
  const id = Number(conversationId);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isDeleted: true },
  });

  if (!user || user.isDeleted) {
    throw new Error("Your account is no longer active.");
  }
  // 1. Validate conversation ID
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid conversation ID.");
  }

  // 2. Check whether the conversation exists
  const conversation = await prisma.conversation.findUnique({
    where: { id },
  });

  if (!conversation) {
    throw new Error("Conversation not found.");
  }

  // 3. Validate message data
  const validatedMessage = messageSchema.safeParse(data);

  if (!validatedMessage.success) {
    throw new Error("Invalid message data.");
  }

  const category = validatedMessage.data.category ?? "General";
  // 4. Check whether the sender belongs to this conversation
  const membership = await prisma.conversationMember.findUnique({
    where: {
      userId_conversationId: {
        userId,
        conversationId: id,
      },
    },
  });

  if (!membership) {
    throw new Error("You are not a member of this conversation.");
  }

  // Block messages in private conversations with deleted users
  if (conversation.type === "Private") {
    const deletedMember = await prisma.conversationMember.findFirst({
      where: {
        conversationId: id,
        userId: { not: userId },
        user: { isDeleted: true },
      },
    });

    if (deletedMember) {
      throw new Error("You cannot send messages to a deleted account.");
    }
  }

  // 5. Create message and, if needed, its task
  return prisma.$transaction(async (tx) => {
    const message = await tx.message.create({
      data: {
        conversationId: id,
        senderId: userId,
        content: validatedMessage.data.content,
        category,
      },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true,
            photoUrl: true,
          },
        },
      },
    });
    // messagee receipt
    const recipients = await tx.conversationMember.findMany({
      where: {
        conversationId: id,
        userId: { not: userId },
        user: { isDeleted: false },
      },
      select: {
        userId: true,
      },
    });

    if (recipients.length > 0) {
      await tx.messageReceipt.createMany({
        data: recipients.map((recipient) => ({
          messageId: message.id,
          userId: recipient.userId,
        })),
      });
    }

    // Only Task-category messages create tasks automatically
    if (category === "Task") {
      const groupTitle =
        conversation.type === "Group"
          ? conversation.name || "Untitled"
          : "Untitled";

      const taskGroup = await tx.taskGroup.upsert({
        where: {
          userId_conversationId: {
            userId,
            conversationId: id,
          },
        },
        update: {},
        create: {
          title: groupTitle,
          userId,
          conversationId: id,
        },
      });
      await tx.task.create({
        data: {
          userId,
          messageId: message.id,
          taskGroupId: taskGroup.id,
          content: null,
          deadline: validatedMessage.data.deadline
            ? new Date(validatedMessage.data.deadline)
            : null,
        },
      });
    }

    return tx.message.findUnique({
      where: { id: message.id },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true,
            photoUrl: true,
          },
        },
        receipts: true,
      },
    });
  });
};
const updateMessage = async ({ userId, messageId, data }) => {
  const id = Number(messageId);

  // 1. Validate message ID
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid message ID.");
  }

  // 2. Check whether the user is active
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isDeleted: true },
  });

  if (!user || user.isDeleted) {
    throw new Error("Your account is no longer active.");
  }

  // 3. Validate incoming data
  const validatedMessage = messageSchema.safeParse(data);

  if (!validatedMessage.success) {
    throw new Error("Invalid message data.");
  }

  // 4. Find the message
  const message = await prisma.message.findUnique({
    where: { id },
  });

  if (!message) {
    throw new Error("Message not found.");
  }

  // 5. Only the sender can edit the message
  if (message.senderId !== userId) {
    throw new Error("You can only edit your own messages.");
  }

  // 6. Check conversation membership
  const membership = await prisma.conversationMember.findUnique({
    where: {
      userId_conversationId: {
        userId,
        conversationId: message.conversationId,
      },
    },
  });

  if (!membership) {
    throw new Error("You are not a member of this conversation.");
  }

  const existingTask = await prisma.task.findUnique({
    where: { messageId: id },
  });

  // 7. Completed tasks cannot be edited
  if (existingTask?.status === "Completed") {
    throw new Error("Completed tasks cannot be edited.");
  }

  const finalCategory = validatedMessage.data.category ?? message.category;

  // 8. A message already converted to a task must remain a Task
  // means already a task and user wants to change its category and the category is not task

  if (
    existingTask &&
    validatedMessage.data.category &&
    validatedMessage.data.category !== "Task"
  ) {
    throw new Error("A task message must remain in the Task category.");
  }

  const hasDeadline = Object.hasOwn(validatedMessage.data, "deadline");

  if (
    hasDeadline &&
    validatedMessage.data.deadline &&
    finalCategory !== "Task"
  ) {
    throw new Error("Deadline can only be added to a Task.");
  }

  // 9. Update message and its related task
  return prisma.$transaction(async (tx) => {
    await tx.message.update({
      where: { id },
      data: {
        content: validatedMessage.data.content,
        category: finalCategory,
        editedAt: new Date(),
      },
    });

    if (finalCategory === "Task") {
      if (existingTask) {
        // Update deadline of an existing task
        if (hasDeadline) {
          await tx.task.update({
            where: { messageId: id },
            data: {
              deadline: validatedMessage.data.deadline
                ? new Date(validatedMessage.data.deadline)
                : null,
            },
          });
        }
      } else {
        // Convert this message into a task
        const conversation = await tx.conversation.findUnique({
          where: { id: message.conversationId },
        });

        const groupTitle =
          conversation.type === "Group"
            ? conversation.name || "Untitled"
            : "Untitled";

        // find the task group if not exists create one
        const taskGroup = await tx.taskGroup.upsert({
          where: {
            userId_conversationId: {
              userId,
              conversationId: message.conversationId,
            },
          },
          // no update cause we only have to find and create if not
          update: {},
          create: {
            title: groupTitle,
            userId,
            conversationId: message.conversationId,
          },
        });

        // create task and associate taskgroup with it
        await tx.task.create({
          data: {
            userId,
            messageId: id,
            taskGroupId: taskGroup.id,
            content: null,
            deadline: validatedMessage.data.deadline
              ? new Date(validatedMessage.data.deadline)
              : null,
          },
        });
      }
    }

    // Return the complete message for the socket event
    return tx.message.findUnique({
      where: { id },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true,
            photoUrl: true,
          },
        },
        receipts: true,
      },
    });
  });
};

const deleteMessage = async ({ userId, messageId }) => {
  const id = Number(messageId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid Message ID.");
  }

  const message = await prisma.message.findUnique({
    where: { id },
  });

  if (!message) {
    throw new Error("Message not found.");
  }

  if (message.senderId !== userId) {
    throw new Error("You can only delete your own messages.");
  }

  const task = await prisma.task.findUnique({
    where: { messageId: id },
  });

  // Completed tasks cannot be deleted
  if (task?.status === "Completed") {
    throw new Error("Completed tasks cannot be deleted.");
  }

  await prisma.$transaction(async (tx) => {
    if (task) {
      await tx.task.delete({
        where: { id: task.id },
      });

      // clean up if no task inside task group then del task group
      const remainingTasks = await tx.task.count({
        where: { taskGroupId: task.taskGroupId },
      });

      if (remainingTasks === 0) {
        await tx.taskGroup.delete({
          where: { id: task.taskGroupId },
        });
      }
    }

    await tx.message.delete({
      where: { id },
    });
  });

  return {
    messageId: id,
    conversationId: message.conversationId,
  };
};
module.exports = { createMessage, updateMessage, deleteMessage };
