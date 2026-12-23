const { prisma } = require("../config/prisma");

const createTask = async (req, res) => {
  try {
    const { userId } = req.user;
    const { messageId, title, content, deadline, taskGroupId } = req.body;

    if (deadline && isNaN(Date.parse(deadline))) {
      return res.status(400).json({
        message: "Invalid deadline.",
      });
    }

    // Convert an existing message into a task
    if (messageId !== undefined && messageId !== null) {
      const parsedMessageId = Number(messageId);

      if (!Number.isInteger(parsedMessageId) || parsedMessageId <= 0) {
        return res.status(400).json({
          message: "Invalid message ID.",
        });
      }

      const message = await prisma.message.findUnique({
        where: { id: parsedMessageId },
        include: {
          conversation: {
            include: {
              members: {
                where: { userId },
              },
            },
          },
        },
      });

      if (!message) {
        return res.status(404).json({
          message: "Message not found.",
        });
      }

      // Verify conversation membership
      if (message.conversation.members.length === 0) {
        return res.status(403).json({
          message: "You are not a member of this conversation.",
        });
      }

      // Only the original sender can convert their message
      if (message.senderId !== userId) {
        return res.status(403).json({
          message: "You can only convert your own messages into tasks.",
        });
      }

      // Check whether this message was already converted
      const existingTask = await prisma.task.findUnique({
        where: { messageId: parsedMessageId },
      });

      if (existingTask) {
        return res.status(409).json({
          message: "This message has already been converted into a task.",
        });
      }

      const groupTitle =
        message.conversation.type === "Group"
          ? message.conversation.name || "Untitled"
          : "Untitled";

      const taskGroup = await prisma.taskGroup.upsert({
        where: {
          userId_conversationId: {
            userId,
            conversationId: message.conversationId,
          },
        },
        update: {},
        create: {
          title: groupTitle,
          userId,
          conversationId: message.conversationId,
        },
      });

      const task = await prisma.task.create({
        data: {
          userId,
          messageId: parsedMessageId,
          taskGroupId: taskGroup.id,
          content: null,
          deadline: deadline ? new Date(deadline) : null,
        },
      });

      return res.status(201).json({
        message: "Task created successfully.",
        task,
      });
    }

    // Manually create a task

    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        message: "Task content is required.",
      });
    }

    let taskGroup;

    // Add task to an existing group
    if (taskGroupId !== undefined && taskGroupId !== null) {
      const parsedTaskGroupId = Number(taskGroupId);

      if (!Number.isInteger(parsedTaskGroupId) || parsedTaskGroupId <= 0) {
        return res.status(400).json({
          message: "Invalid task group ID.",
        });
      }

      taskGroup = await prisma.taskGroup.findFirst({
        where: {
          id: parsedTaskGroupId,
          userId,
          conversationId: null,
        },
      });

      if (!taskGroup) {
        return res.status(404).json({
          message: "Task group not found.",
        });
      }
    } else {
      // Create a new task group
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          message: "Task group title is required.",
        });
      }

      taskGroup = await prisma.taskGroup.findFirst({
        where: {
          title: title.trim(),
          userId,
          conversationId: null,
        },
      });

      if (!taskGroup) {
        taskGroup = await prisma.taskGroup.create({
          data: {
            title: title.trim(),
            userId,
          },
        });
      }
    }

    // task created even if taskgroup exists and new taskgroup too

    const task = await prisma.task.create({
      data: {
        userId,
        taskGroupId: taskGroup.id,
        content: content.trim(),
        deadline: deadline ? new Date(deadline) : null,
      },
    });

    return res.status(201).json({
      message: "Task created successfully.",
      task,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// getMytasks

const getMyTasks = async (req, res) => {
  try {
    // userId
    const { userId } = req.user;

    // get taskGroup having that user
    const taskGroups = await prisma.taskGroup.findMany({
      where: {
        userId,
        tasks: {
          some: {
            status: "Pending", // taskgroup containing pending
          },
        },
      },
      select: {
        id: true,
        title: true,
        conversation: {
          select: {
            type: true,
          },
        },
        tasks: {
          where: {
            status: "Pending", // actual pending tasks
          },
          select: {
            id: true,
            content: true,
            deadline: true,
            status: true,
            message: {
              // also selecting message to display content
              select: {
                content: true,
              },
            },
          },
        },
      },
    });
    if (taskGroups.length === 0) {
      return res.status(200).json({
        message: "No pending tasks found.",
        taskGroups: [],
      });
    }

    return res.status(200).json({
      message: "Tasks fetched successfully.",
      taskGroups,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// update Task
const updateTask = async (req, res) => {
  try {
    const { userId } = req.user;
    const taskId = Number(req.params.taskId);
    const { title, content, deadline } = req.body;

    // Validate task ID
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({
        message: "Invalid task ID.",
      });
    }

    // Find task
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        userId,
      },
      include: {
        taskGroup: true,
        message: {
          include: {
            conversation: true,
          },
        },
      },
    });

    // Validate task
    if (!task) {
      return res.status(404).json({
        message: "Task not found.",
      });
    }

    if (task.status !== "Pending") {
      return res.status(400).json({
        message: "Completed tasks cannot be updated.",
      });
    }

    // Check whether TaskGroup title can be changed
    const isManualTask = !task.messageId;
    const isPrivateTask = task.message?.conversation.type === "Private";

    const canUpdateTitle = isManualTask || isPrivateTask;

    // Validate title
    if (title !== undefined) {
      if (!canUpdateTitle) {
        return res.status(400).json({
          message: "Cannot rename a group conversation's task heading.",
        });
      }

      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          message: "Task group title cannot be empty.",
        });
      }
    }

    // Validate content
    if (content !== undefined) {
      if (typeof content !== "string" || !content.trim()) {
        return res.status(400).json({
          message: "Task content cannot be empty.",
        });
      }
    }

    // Validate deadline
    if (deadline !== undefined && deadline !== null) {
      if (typeof deadline !== "string" || isNaN(Date.parse(deadline))) {
        return res.status(400).json({
          message: "Invalid deadline.",
        });
      }
    }

    // empty request
    if (
      title === undefined &&
      content === undefined &&
      deadline === undefined
    ) {
      return res.status(400).json({
        message: "Provide at least one field to update.",
      });
    }
    // Transaction and updates will go here.

    const updatedTask = await prisma.$transaction(async (tx) => {
      // update title if provided
      if (title !== undefined) {
        await tx.taskGroup.update({
          where: {
            id: task.taskGroupId,
          },
          data: {
            title: title.trim(),
          },
        });
      }

      // If message-based task, update original chat message
      if (content !== undefined && !isManualTask) {
        await tx.message.update({
          where: {
            id: task.messageId,
          },
          data: {
            content: content.trim(),
            editedAt: new Date(),
          },
        });
      }

      // Update task
      const updatedTask = await tx.task.update({
        where: {
          id: taskId,
        },
        data: {
          ...(content !== undefined &&
            isManualTask && { content: content.trim() }),
          ...(deadline !== undefined && {
            deadline: deadline === null ? null : new Date(deadline),
          }),
        },
        include: {
          taskGroup: true,
          message: {
            select: {
              content: true,
            },
          },
        },
      });

      return updatedTask;
    });
    return res.status(200).json({
      message: "Task updated successfully.",
      task: updatedTask,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// update task status

const updateTaskStatus = async (req, res) => {
  try {
    const { userId } = req.user;
    const taskId = Number(req.params.taskId);
    const { status } = req.body;
    // Validate task ID
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({
        message: "Invalid task ID.",
      });
    }
    // Validate status
    if (!["Pending", "Completed"].includes(status)) {
      return res.status(400).json({
        message: "Invalid task status.",
      });
    }

    // Find task
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        userId,
      },
    });

    // Validate task
    if (!task) {
      return res.status(404).json({
        message: "Task not found.",
      });
    }
    if (task.status === "Completed" && status === "Pending") {
      return res.status(400).json({
        message: "Completed tasks cannot be reopened.",
      });
    }
    const updatedTask = await prisma.task.update({
      where: {
        id: taskId,
      },
      data: {
        status,
        completedAt:
          status === "Completed" ? task.completedAt || new Date() : null,
      },
    });
    return res.status(200).json({
      message: "Task status updated successfully.",
      task: updatedTask,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// get work

const getMyWork = async (req, res) => {
  try {
    const { userId } = req.user;

    const taskGroups = await prisma.taskGroup.findMany({
      where: {
        userId,
        tasks: {
          some: {
            status: "Completed",
          },
        },
      },
      select: {
        id: true,
        title: true,
        tasks: {
          where: {
            status: "Completed",
          },
          select: {
            id: true,
            content: true,
            deadline: true,
            completedAt: true,
            message: {
              select: {
                content: true,
              },
            },
          },
        },
      },
    });
    if (taskGroups.length === 0) {
      return res.status(200).json({
        message: "No completed tasks found.",
        taskGroups: [],
      });
    }

    return res.status(200).json({
      message: "Completed tasks fetched successfully.",
      taskGroups,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// delete task : no message and completed task deletion

const deleteTask = async (req, res) => {
  try {
    const { userId } = req.user;
    const taskId = Number(req.params.taskId);
    // Validate task ID
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({
        message: "Invalid task ID.",
      });
    }
    // Find task
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        userId,
      },
    });

    // Validate task
    if (!task) {
      return res.status(404).json({
        message: "Task not found.",
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.task.delete({
        where: {
          id: taskId,
        },
      });
      const remainingtask = await tx.task.count({
        where: {
          taskGroupId: task.taskGroupId,
        },
      });
      if (remainingtask === 0) {
        await tx.taskGroup.delete({
          where: {
            id: task.taskGroupId,
          },
        });
      }
    });
    return res.status(200).json({
      message: "Task deleted successfully.",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// get All tasks including both pending and completed
const getAllTasks = async (req, res) => {
  try {
    const { userId } = req.user;

    const taskGroups = await prisma.taskGroup.findMany({
      where: {
        userId,
        tasks: {
          some: {}, // atleast one relatd record
        },
      },
      select: {
        id: true,
        title: true,
        tasks: {
          select: {
            id: true,
            content: true,
            deadline: true,
            status: true,
            completedAt: true,
            message: {
              select: {
                content: true,
              },
            },
          },
        },
      },
    });
    return res.status(200).json({
      message: "All tasks fetched successfully.",
      taskGroups,
    });
  } catch (error) {
    console.error("Error fetching all tasks:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};
module.exports = {
  createTask,
  getMyTasks,
  updateTask,
  updateTaskStatus,
  getMyWork,
  deleteTask,
  getAllTasks,
};
