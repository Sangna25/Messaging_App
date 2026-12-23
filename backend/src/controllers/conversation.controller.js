const { prisma } = require("../config/prisma");
const crypto = require("crypto");
const { uploadToCloudinary } = require("../utils/cloudinaryUpload");
const createPrivateConversation = async (req, res) => {
  const { userId: senderId } = req.user;
  const receiverId = Number(req.params.userId);

  // validate user id
  if (!Number.isInteger(receiverId) || receiverId <= 0) {
    return res.status(400).json({
      message: "Invalid user ID.",
    });
  }

  // same sender and receiver

  if (senderId === receiverId) {
    return res.status(400).json({
      message: "You cannot create a conversation with yourself.",
    });
  }
  // check the receiver side
  try {
    const receiverUser = await prisma.user.findUnique({
      where: {
        id: receiverId,
      },
      select: {
        id: true,
        isDeleted: true,
      },
    });
    // check if exists and not deleted
    if (!receiverUser) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    if (receiverUser.isDeleted) {
      return res.status(403).json({
        message: "This account has been deleted.",
      });
    }

    // established a connection
    const acceptedConnection = await prisma.connectionRequest.findFirst({
      where: {
        status: "Accepted",
        OR: [
          {
            senderId: senderId,
            receiverId: receiverId,
          },
          {
            senderId: receiverId,
            receiverId: senderId,
          },
        ],
      },
    });

    if (!acceptedConnection) {
      return res.status(403).json({
        message: "You can only start a conversation with connected users.",
      });
    }
    const existingConversation = await prisma.conversation.findFirst({
      where: {
        type: "Private",
        AND: [
          {
            members: {
              some: {
                userId: senderId,
              },
            },
          },
          {
            members: {
              some: {
                userId: receiverId,
              },
            },
          },
        ],
      },
      include: {
        members: true,
      },
    });

    if (existingConversation && existingConversation.members.length === 2) {
      // Return the existing conversation
      return res.status(200).json({
        message: "Private conversation already exists.",
        conversation: existingConversation,
      });
    }

    // new conversation
    const newConversation = await prisma.$transaction(async (tx) => {
      // create private conversation
      const conversation = await tx.conversation.create({
        data: {
          type: "Private",
        },
      });

      //adding users as members
      await tx.conversationMember.createMany({
        data: [
          {
            userId: senderId,
            conversationId: conversation.id,
            isAdmin: false,
          },
          {
            userId: receiverId,
            conversationId: conversation.id,
            isAdmin: false,
          },
        ],
      });

      // return conversation with members thats was created
      return tx.conversation.findUnique({
        where: {
          id: conversation.id,
        },
        include: {
          members: true,
        },
      });
    });

    // 4. Send response
    return res.status(201).json({
      message: "Private conversation created successfully.",
      conversation: newConversation,
    });
  } catch (error) {
    console.log("Error Message while creating private conversation:", error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// Group
const createGroupConversations = async (req, res) => {
  let uploadedImage;
  try {
    // request data
    const { userId } = req.user;
    const { name: groupName, photoUrl } = req.body;
    // vaidate grp name
    if (!groupName || typeof groupName !== "string" || !groupName.trim()) {
      return res.status(400).json({
        message: "Group name is required.",
      });
    }
    // Upload group photo if provided
    if (req.file) {
      uploadedImage = await uploadToCloudinary(
        req.file.buffer,
        "messaging-app/group-photos",
      );
    }
    // invite code
    let inviteCode = crypto.randomBytes(6).toString("hex");
    let existingCode = await prisma.conversation.findUnique({
      where: {
        inviteCode: inviteCode,
      },
    });
    while (existingCode) {
      inviteCode = crypto.randomBytes(6).toString("hex");
      existingCode = await prisma.conversation.findUnique({
        where: { inviteCode },
      });
    }
    //  prisma transaction
    const newGroup = await prisma.$transaction(async (tx) => {
      // conversation record
      const newConversation = await tx.conversation.create({
        data: {
          type: "Group",
          name: groupName.trim(),
          photoUrl: uploadedImage?.secure_url || null,
          photoPublicId: uploadedImage?.public_id || null,
          inviteCode: inviteCode,
        },
      });
      // conversation Member
      await tx.conversationMember.create({
        data: {
          userId: userId,
          conversationId: newConversation.id,
          isAdmin: true,
        },
      });
      //return
      return tx.conversation.findUnique({
        where: { id: newConversation.id },
        include: {
          members: true,
        },
      });
    });
    return res.status(201).json({
      message: "Group created successfully.",
      conversation: newGroup,
      inviteCode: inviteCode,
    });
  } catch (error) {
    console.log("Error creating group conversation:", error);
    // Clean up uploaded image if group creation fails
    if (uploadedImage?.public_id) {
      await require("../config/cloudinary")
        .uploader.destroy(uploadedImage.public_id)
        .catch((cleanupError) =>
          console.error("Group photo cleanup failed:", cleanupError),
        );
    }

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// join group : other members joins from invite code

const joinGroup = async (req, res) => {
  try {
    const { userId } = req.user;
    const { inviteCode } = req.body;
    // validate invite code
    if (
      typeof inviteCode !== "string" ||
      !/^[a-f0-9]{12}$/i.test(inviteCode.trim())
    ) {
      return res.status(400).json({
        message: "Invalid invite code.",
      });
    }
    // find the group
    const normalizedInviteCode = inviteCode.trim().toLowerCase();
    const group = await prisma.conversation.findUnique({
      where: {
        inviteCode: normalizedInviteCode,
      },
    });
    // check if grp exists and is group
    if (!group || group.type !== "Group") {
      return res.status(404).json({
        message: "Group not found. Please check the invite code.",
      });
    }

    // check if existing member
    const existingMember = await prisma.conversationMember.findUnique({
      where: {
        // and match
        userId_conversationId: {
          userId,
          conversationId: group.id,
        },
      },
    });

    if (existingMember) {
      return res.status(400).json({
        message: "You are already a member of this group.",
      });
    }

    // new member
    const newMember = await prisma.conversationMember.create({
      data: {
        userId: userId,
        conversationId: group.id,
        isAdmin: false,
      },
    });
    return res.status(200).json({
      message: "You have successfully joined the group.",
      member: newMember,
    });
  } catch (error) {
    console.error("Error joining group:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};
// all conversation for a user

const getAllConversations = async (req, res) => {
  try {
    // log in user
    const { userId } = req.user;
    // fetch conversation
    const conversations = await prisma.conversation.findMany({
      where: {
        members: {
          some: {
            userId,
          },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                username: true,
                photoUrl: true,
                isDeleted: true,
              },
            },
          },
        },
        messages: {
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
          select: {
            id: true,
            content: true,
            senderId: true,
            createdAt: true,
            category: true,
          },
        },
      },
    });
    if (conversations.length === 0) {
      // empty
      return res.status(200).json({
        message: "No conversations found.",
        conversations: [],
      });
    }
    // Fetch unread receipts for the logged-in user
    const unreadReceipts = await prisma.messageReceipt.findMany({
      where: {
        userId,
        readAt: null,
      },
      select: {
        message: {
          select: {
            conversationId: true,
          },
        },
      },
    });

    // Count unread messages per conversation
    const unreadCounts = {};

    unreadReceipts.forEach((receipt) => {
      const conversationId = receipt.message.conversationId;

      unreadCounts[conversationId] = (unreadCounts[conversationId] || 0) + 1;
    });

    // Attach unread count to each conversation
    const conversationsWithUnreadCounts = conversations.map((conversation) => ({
      ...conversation,
      unreadCount: unreadCounts[conversation.id] || 0,
    }));
    // return conversations and message
    // success
    return res.status(200).json({
      message: "Conversations fetched successfully.",
      conversations: conversationsWithUnreadCounts,
    });
  } catch (error) {
    console.error("Error fetching conversations:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// filter by category
const getConversationsByCategory = async (req, res) => {
  try {
    const { userId } = req.user;
    const { category } = req.query;

    const validCategories = ["General", "Decision", "Task", "Update"];

    if (!validCategories.includes(category)) {
      return res.status(400).json({
        message: "Invalid message category.",
      });
    }

    const conversations = await prisma.conversation.findMany({
      where: {
        members: {
          some: { userId },
        },
        messages: {
          some: { category },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                username: true,
                photoUrl: true,
                isDeleted: true,
              },
            },
          },
        },
        messages: {
          where: { category },
          orderBy: { createdAt: "desc" },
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
            receipts: {
              select: {
                userId: true,
                deliveredAt: true,
                readAt: true,
              },
            },
          },
        },
      },
    });

    const unreadReceipts = await prisma.messageReceipt.findMany({
      where: {
        userId,
        readAt: null,
        message: {
          category,
        },
      },
      select: {
        message: {
          select: {
            conversationId: true,
          },
        },
      },
    });

    const unreadCounts = {};

    unreadReceipts.forEach(({ message }) => {
      unreadCounts[message.conversationId] =
        (unreadCounts[message.conversationId] || 0) + 1;
    });

    const result = conversations.map((conversation) => ({
      ...conversation,
      unreadCount: unreadCounts[conversation.id] || 0,
    }));

    return res.status(200).json({
      message: "Category conversations fetched successfully.",
      conversations: result,
    });
  } catch (error) {
    console.error("Error fetching category conversations:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// updating grp name
const updateGroupName = async (req, res) => {
  let uploadedImage;
  try {
    const { userId } = req.user;
    const { conversationId } = req.params;
    const { groupName } = req.body;
    const parsedConversationId = Number(conversationId);

    if (!Number.isInteger(parsedConversationId) || parsedConversationId <= 0) {
      return res.status(400).json({
        message: "Invalid conversation ID.",
      });
    }

    // group
    const group = await prisma.conversation.findUnique({
      where: {
        id: parsedConversationId,
      },
    });
    // validate grp
    if (!group || group.type !== "Group") {
      return res.status(404).json({
        message: "Group not found.",
      });
    }
    // admin
    const user = await prisma.conversationMember.findUnique({
      where: {
        userId_conversationId: {
          userId,
          conversationId: parsedConversationId,
        },
      },
    });
    if (!user || !user.isAdmin) {
      return res.status(403).json({
        message: "Only group admins can update the group name.",
      });
    }
    // validate update fields
    if (groupName === undefined && !req.file) {
      return res.status(400).json({
        message: "Provide a group name or photo to update.",
      });
    }

    if (
      groupName !== undefined &&
      (typeof groupName !== "string" || !groupName.trim())
    ) {
      return res.status(400).json({
        message: "Group name cannot be empty.",
      });
    }
    // Upload new group photo if provided
    if (req.file) {
      uploadedImage = await uploadToCloudinary(
        req.file.buffer,
        "messaging-app/group-photos",
      );
    }
    // update grp name and return grp
    const updatedGroup = await prisma.conversation.update({
      where: {
        id: parsedConversationId,
      },
      data: {
        ...(groupName !== undefined && {
          name: groupName.trim(),
        }),
        ...(uploadedImage && {
          photoUrl: uploadedImage.secure_url,
          photoPublicId: uploadedImage.public_id,
        }),
      },
    });

    // Delete previous photo after successful DB update
    if (uploadedImage && group.photoPublicId) {
      try {
        await cloudinary.uploader.destroy(group.photoPublicId);
      } catch (deleteError) {
        console.error("Old group photo deletion failed:", deleteError);
      }
    }

    return res.status(200).json({
      message: "Group details updated successfully.",
      group: updatedGroup,
    });
  } catch (error) {
    console.error("Error updating group name:", error);
    // Clean up newly uploaded image if DB update failed
    if (uploadedImage?.public_id) {
      await cloudinary.uploader
        .destroy(uploadedImage.public_id)
        .catch((cleanupError) =>
          console.error("New group photo cleanup failed:", cleanupError),
        );
    }
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

const regenerateInviteCode = async (req, res) => {
  try {
    const { userId } = req.user;
    const { conversationId } = req.params;
    // validate id
    const parsedConversationId = Number(conversationId);
    if (!Number.isInteger(parsedConversationId) || parsedConversationId <= 0) {
      return res.status(400).json({
        message: "Invalid conversation ID.",
      });
    }
    // group
    const group = await prisma.conversation.findUnique({
      where: {
        id: parsedConversationId,
      },
    });
    // validate grp
    if (!group || group.type !== "Group") {
      return res.status(404).json({
        message: "Group not found.",
      });
    }

    // get user and check if exists and admin
    const user = await prisma.conversationMember.findUnique({
      where: {
        userId_conversationId: {
          userId,
          conversationId: parsedConversationId,
        },
      },
    });
    if (!user || !user.isAdmin) {
      return res.status(403).json({
        message: "Only group admins can regenerate the invite code.",
      });
    }

    // new unique invite code
    let inviteCode = crypto.randomBytes(6).toString("hex");

    let existingCode = await prisma.conversation.findUnique({
      where: {
        inviteCode,
      },
    });

    while (existingCode) {
      inviteCode = crypto.randomBytes(6).toString("hex");

      existingCode = await prisma.conversation.findUnique({
        where: {
          inviteCode,
        },
      });
    }

    // update group
    const updatedGroup = await prisma.conversation.update({
      where: {
        id: parsedConversationId,
      },
      data: {
        inviteCode,
      },
    });

    return res.status(200).json({
      message: "Invite code regenerated successfully.",
      inviteCode: updatedGroup.inviteCode,
    });
  } catch (error) {
    console.error("Error regenerating invite code:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// leave group
const leaveGroup = async (req, res) => {
  try {
    const { userId } = req.user;
    const { conversationId } = req.params;
    // validate id
    const parsedConversationId = Number(conversationId);
    if (!Number.isInteger(parsedConversationId) || parsedConversationId <= 0) {
      return res.status(400).json({
        message: "Invalid conversation ID.",
      });
    }
    // group
    const group = await prisma.conversation.findUnique({
      where: {
        id: parsedConversationId,
      },
    });
    // validate grp
    if (!group || group.type !== "Group") {
      return res.status(404).json({
        message: "Group not found.",
      });
    }

    //check if member
    const member = await prisma.conversationMember.findUnique({
      where: {
        userId_conversationId: {
          userId,
          conversationId: parsedConversationId,
        },
      },
    });

    if (!member) {
      return res.status(403).json({
        message: "You are not a member of this group.",
      });
    }
    if (member.isAdmin) {
      return res.status(400).json({
        message: "Please transfer admin rights before leaving the group.",
      });
    }
    // delete conversationMember thus no longer a part of grp
    await prisma.conversationMember.delete({
      where: {
        userId_conversationId: {
          userId,
          conversationId: parsedConversationId,
        },
      },
    });

    // success
    return res.status(200).json({
      message: "You have successfully left the group.",
    });
  } catch (error) {
    console.error("Error leaving group:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// transfer admin rights : one admin per grp
const transferAdmin = async (req, res) => {
  try {
    const { userId } = req.user;
    const { conversationId } = req.params;
    const { newAdminId } = req.body;
    // validate id
    const parsedConversationId = Number(conversationId);
    if (!Number.isInteger(parsedConversationId) || parsedConversationId <= 0) {
      return res.status(400).json({
        message: "Invalid conversation ID.",
      });
    }
    // validate new admin id
    const parsedNewAdminId = Number(newAdminId);

    if (!Number.isInteger(parsedNewAdminId) || parsedNewAdminId <= 0) {
      return res.status(400).json({
        message: "Invalid new admin ID.",
      });
    }
    // verify grp
    const group = await prisma.conversation.findUnique({
      where: {
        id: parsedConversationId,
      },
    });
    // validate grp
    if (!group || group.type !== "Group") {
      return res.status(404).json({
        message: "Group not found.",
      });
    }

    // verify current admin

    const existingAdmin = await prisma.conversationMember.findUnique({
      where: {
        userId_conversationId: {
          userId,
          conversationId: parsedConversationId,
        },
      },
    });
    if (!existingAdmin || !existingAdmin.isAdmin) {
      return res.status(403).json({
        message: "Only the current group admin can transfer admin rights.",
      });
    }
    // no self transfer
    if (userId === parsedNewAdminId) {
      return res.status(400).json({
        message: "You are already the group admin.",
      });
    }
    // check to be admin is the member or not
    const newAdmin = await prisma.conversationMember.findUnique({
      where: {
        userId_conversationId: {
          userId: parsedNewAdminId,
          conversationId: parsedConversationId,
        },
      },
    });

    if (!newAdmin) {
      return res.status(400).json({
        message: "The selected user is not a member of this group.",
      });
    }

    // transfer admin right current to new
    await prisma.$transaction(async (tx) => {
      // current admin turns to member
      await tx.conversationMember.update({
        where: {
          userId_conversationId: {
            userId,
            conversationId: parsedConversationId,
          },
        },
        data: {
          isAdmin: false,
        },
      });
      // member to new admin

      await tx.conversationMember.update({
        where: {
          userId_conversationId: {
            userId: parsedNewAdminId,
            conversationId: parsedConversationId,
          },
        },
        data: {
          isAdmin: true,
        },
      });
    });
    // success
    return res.status(200).json({
      message: "Admin rights transferred successfully.",
    });
  } catch (error) {
    console.error("Error transferring admin rights:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};
// delete Group
const deleteGroup = async (req, res) => {
  try {
    // get user
    const { userId } = req.user;
    // get and validate group
    const { conversationId } = req.params;
    const parsedConversationId = Number(conversationId);
    if (!Number.isInteger(parsedConversationId) || parsedConversationId <= 0) {
      return res.status(400).json({
        message: "Invalid conversation ID.",
      });
    }
    // check whether the group exists
    const group = await prisma.conversation.findUnique({
      where: {
        id: parsedConversationId,
      },
    });
    // validate grp
    if (!group || group.type !== "Group") {
      return res.status(404).json({
        message: "Group not found.",
      });
    }

    // check if user is admin of that group
    const existingAdmin = await prisma.conversationMember.findUnique({
      where: {
        userId_conversationId: {
          userId,
          conversationId: parsedConversationId,
        },
      },
    });
    if (!existingAdmin || !existingAdmin.isAdmin) {
      return res.status(403).json({
        message: "Only the group admin can delete group.",
      });
    }

    // delete
    await prisma.$transaction(async (tx) => {
      // find all messages
      const messages = await tx.message.findMany({
        where: {
          conversationId: parsedConversationId,
        },
        select: {
          id: true,
        },
      });
      const messageIds = messages.map((message) => message.id);
      const tasks = await tx.task.findMany({
        where: {
          messageId: {
            in: messageIds,
          },
        },
        select: {
          taskGroupId: true,
        },
      });

      const taskGroupIds = [...new Set(tasks.map((task) => task.taskGroupId))];

      // delete tasks
      await tx.task.deleteMany({
        where: {
          messageId: {
            in: messageIds,
          },
        },
      });

      for (const taskGroupId of taskGroupIds) {
        const remainingTasks = await tx.task.count({
          where: {
            taskGroupId,
          },
        });

        if (remainingTasks === 0) {
          await tx.taskGroup.delete({
            where: {
              id: taskGroupId,
            },
          });
        }
      }
      // delete messages

      await tx.message.deleteMany({
        where: {
          conversationId: parsedConversationId,
        },
      });

      // delete membership

      await tx.conversationMember.deleteMany({
        where: {
          conversationId: parsedConversationId,
        },
      });

      // delete conversation record so actual deletion

      await tx.conversation.delete({
        where: {
          id: parsedConversationId,
        },
      });
    });

    // success
    return res.status(200).json({
      message: "Group and all associated data deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting group:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};
module.exports = {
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
};
