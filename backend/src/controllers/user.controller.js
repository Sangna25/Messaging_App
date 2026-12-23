const { updateProfileSchema } = require("../validators/user.validator");
const { prisma } = require("../config/prisma");
const { uploadToCloudinary } = require("../utils/cloudinaryUpload");

const getMyProfile = async (req, res) => {
  try {
    const { userId } = req.user;
    // get user from db
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        email: true,
        bio: true,
        photoUrl: true,
      },
    });

    // if user doesnt exists
    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }
    // if they do
    return res.status(200).json({
      message: "Profile fetched successfully.",
      user,
    });
  } catch (error) {
    console.error("Get my profile error:", error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

const updateMyProfile = async (req, res) => {
  try {
    const { userId } = req.user;

    const result = updateProfileSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Please correct the following fields.",
        errors: result.error.flatten().fieldErrors,
      });
    }

    const { firstName, lastName, username, bio, phoneNumber } = result.data;

    if (
      firstName === undefined &&
      lastName === undefined &&
      username === undefined &&
      bio === undefined &&
      phoneNumber === undefined
    ) {
      return res.status(400).json({
        message: "Please provide at least one field to update.",
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        firstName,
        lastName,
        username,
        bio,
        phoneNumber,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        email: true,
        bio: true,
        photoUrl: true,
        phoneNumber: true,
      },
    });

    return res.status(200).json({
      message: "Profile updated successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update my profile error:", error);

    if (error.code === "P2002") {
      const field = error.meta?.target;

      if (field?.includes("username")) {
        return res.status(409).json({
          message: "Username already exists.",
        });
      }

      if (field?.includes("phoneNumber")) {
        return res.status(409).json({
          message: "Phone number already exists.",
        });
      }

      return res.status(409).json({
        message: "A unique field already exists.",
      });
    }

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};
// update profile photo

const updateProfilePhoto = async (req, res) => {
  let uploadedImage;
  try {
    const { userId } = req.user;

    // check whether img was received
    if (!req.file) {
      return res.status(400).json({
        message: "Please select a profile photo.",
      });
    }

    // previous image
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { photoPublicId: true },
    });

    if (!existingUser) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    // upload new image to cloudinary
    uploadedImage = await uploadToCloudinary(
      req.file.buffer,
      "messaging-app/profile-photos",
    );

    // save new img

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        photoUrl: uploadedImage.secure_url,
        photoPublicId: uploadedImage.public_id,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        email: true,
        bio: true,
        photoUrl: true,
        phoneNumber: true,
      },
    });
    // Delete the previous Cloudinary image, if one existed
    if (existingUser.photoPublicId) {
      try {
        await cloudinary.uploader.destroy(existingUser.photoPublicId);
      } catch (deleteError) {
        console.error("Old profile photo deletion failed:", deleteError);
      }
    }
    return res.status(200).json({
      message: "Profile photo updated successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update profile photo error:", error);

    // Clean up the newly uploaded image if saving to DB failed
    if (uploadedImage?.public_id) {
      await cloudinary.uploader
        .destroy(uploadedImage.public_id)
        .catch((cleanupError) =>
          console.error("New image cleanup failed:", cleanupError),
        );
    }

    return res.status(500).json({
      message: "Failed to update profile photo.",
    });
  }
};

// search profile through username

const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (typeof q !== "string" || !q.trim()) {
      return res.status(400).json({
        message: "Please provide a valid search query.",
      });
    }
    const { userId } = req.user;

    // suggesting users when typing and they are only 4
    const users = await prisma.user.findMany({
      where: {
        id: {
          not: userId,
        },
        username: {
          contains: q.trim(),
          mode: "insensitive",
        },
        isDeleted: false,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        photoUrl: true,
        bio: true,
      },
      take: 4,
    });

    return res.status(200).json({
      message: "Users fetched successfully.",
      users,
    });
  } catch (error) {
    console.error("Search users error:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// view another users profile

const getUserProfile = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid user ID.",
      });
    }
    const user = await prisma.user.findUnique({
      where: {
        id: id,
        isDeleted: false,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        photoUrl: true,
        bio: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "user not found",
      });
    }
    return res.status(200).json({
      message: "User profile fetched successfully",
      user,
    });
  } catch (error) {
    console.error("Get user profile error:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// sending connection request to establish a conversation

const sendConnectionRequest = async (req, res) => {
  try {
    const { userId } = req.user;
    const receiverId = Number(req.params.userId);

    if (!Number.isInteger(receiverId) || receiverId <= 0) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    if (userId === receiverId) {
      return res.status(400).json({
        message: "You cannot send a connection request to yourself.",
      });
    }

    const receiverUser = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true },
    });

    if (!receiverUser) {
      return res.status(404).json({ message: "User not found." });
    }

    const existingRequest = await prisma.connectionRequest.findFirst({
      where: {
        OR: [
          { senderId: userId, receiverId },
          { senderId: receiverId, receiverId: userId },
        ],
      },
    });

    if (existingRequest) {
      if (existingRequest.status === "Accepted") {
        return res.status(409).json({
          message: "You are already connected.",
        });
      }

      if (existingRequest.status === "Pending") {
        return res.status(409).json({
          message: "A pending connection request already exists.",
        });
      }

      // Either user can resend after rejection
      if (existingRequest.status === "Rejected") {
        const updatedRequest = await prisma.connectionRequest.update({
          where: { id: existingRequest.id },
          data: {
            senderId: userId,
            receiverId,
            status: "Pending",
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

        const io = req.app.get("io");
        io.to(`user_${receiverId}`).emit(
          "newConnectionRequest",
          updatedRequest,
        );

        return res.status(200).json({
          message: "Connection request sent again successfully.",
          request: updatedRequest,
        });
      }
    } // Closes existingRequest

    // Create a new request
    const newRequest = await prisma.connectionRequest.create({
      data: { senderId: userId, receiverId },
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

    const io = req.app.get("io");
    io.to(`user_${receiverId}`).emit("newConnectionRequest", newRequest);

    return res.status(201).json({
      message: "Connection request sent successfully.",
      request: newRequest,
    });
  } catch (error) {
    console.error("Send connection request error:", error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};
// fetch the requests so our useris the receiver & which requests he received

const getReceivedRequests = async (req, res) => {
  try {
    const { userId: receiverId } = req.user;
    if (!receiverId) {
      return res.status(401).json({
        message: "Unauthorized.",
      });
    }
    // fetch where id is receiver id
    // returns request as well as sender info from user
    // returns in array format

    const requests = await prisma.connectionRequest.findMany({
      where: {
        receiverId: receiverId,
        status: "Pending",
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

    if (requests.length === 0) {
      // no requests res
      return res.status(200).json({
        message: "No received connection requests.",
        requests: [],
      });
    }

    // return the requests
    return res.status(200).json({
      message: "Received connection requests fetched successfully.",
      requests,
    });
  } catch (error) {
    console.log("Error in receiving requests: ", error);
    // error res
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// sent requests

const getSentRequests = async (req, res) => {
  try {
    const { userId: senderId } = req.user;
    if (!senderId) {
      return res.status(401).json({
        message: "Unauthorized.",
      });
    }
    // get all the receiver
    const requests = await prisma.connectionRequest.findMany({
      where: {
        senderId: senderId,
        status: "Pending",
      },
      include: {
        receiver: {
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
    if (requests.length === 0) {
      // no requests res
      return res.status(200).json({
        message: "No  connection requests sent.",
        requests: [],
      });
    }

    return res.status(200).json({
      message: "Sent connection requests fetched successfully.",
      requests,
    });
  } catch (error) {
    console.log("Error in request sent: ", error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// accept the requests
const acceptRequests = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { userId } = req.user;
    const id = Number(requestId);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid request ID.",
      });
    }
    const request = await prisma.connectionRequest.findUnique({
      where: {
        id: id,
      },
    });

    if (!request) {
      return res.status(404).json({
        message: "Connection request not found.",
      });
    }

    //Verify the logged-in user is the receiver
    if (request.receiverId !== userId) {
      return res.status(403).json({
        message: "You are not authorized to accept this request.",
      });
    }
    // request status is pending
    if (request.status !== "Pending") {
      return res.status(409).json({
        message: "This connection request has already been processed.",
      });
    }

    // pending request
    const result = await prisma.$transaction(async (tx) => {
      // Accept the connection request
      const updatedRequest = await tx.connectionRequest.update({
        where: { id },
        data: { status: "Accepted" },
      });

      // Check whether a private conversation already exists
      let conversation = await tx.conversation.findFirst({
        where: {
          type: "Private",
          AND: [
            {
              members: {
                some: { userId: request.senderId },
              },
            },
            {
              members: {
                some: { userId: request.receiverId },
              },
            },
          ],
        },
        include: {
          members: true,
        },
      });

      // Create a conversation if one doesn't exist
      if (!conversation || conversation.members.length !== 2) {
        const newConversation = await tx.conversation.create({
          data: {
            type: "Private",
          },
        });

        await tx.conversationMember.createMany({
          data: [
            {
              userId: request.senderId,
              conversationId: newConversation.id,
              isAdmin: false,
            },
            {
              userId: request.receiverId,
              conversationId: newConversation.id,
              isAdmin: false,
            },
          ],
        });

        conversation = await tx.conversation.findUnique({
          where: { id: newConversation.id },
          include: {
            members: true,
          },
        });
      }

      return {
        updatedRequest,
        conversation,
      };
    });

    const io = req.app.get("io");

    io.to(`user_${request.senderId}`).emit("connectionRequestAccepted", {
      request: result.updatedRequest,
      conversation: result.conversation,
    });

    return res.status(200).json({
      message: "Connection request accepted successfully.",
      request: result.updatedRequest,
      conversation: result.conversation,
    });
  } catch (error) {
    console.error("Accept connection request error:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};
// reject requests
const rejectRequests = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { userId } = req.user;
    const id = Number(requestId);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid request ID.",
      });
    }
    const request = await prisma.connectionRequest.findUnique({
      where: {
        id: id,
      },
    });

    if (!request) {
      return res.status(404).json({
        message: "Connection request not found.",
      });
    }

    //Verify the logged-in user is the receiver
    if (request.receiverId !== userId) {
      return res.status(403).json({
        message: "You are not authorized to reject this request.",
      });
    }
    // request status is pending
    if (request.status !== "Pending") {
      return res.status(409).json({
        message: "This connection request has already been processed.",
      });
    }

    // pending request
    const updatedRequest = await prisma.connectionRequest.update({
      where: {
        id: request.id,
      },
      data: {
        status: "Rejected",
      },
    });

    return res.status(200).json({
      message: "Connection request rejected successfully.",
      request: updatedRequest,
    });
  } catch (error) {
    console.error("Reject connection request error:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// cancel requests : gets deleted from db

const cancelRequests = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { userId } = req.user;

    // validate requestId
    const id = Number(requestId);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid request ID.",
      });
    }
    // connection request in db
    const request = await prisma.connectionRequest.findUnique({
      where: {
        id: id,
      },
    });

    if (!request) {
      return res.status(404).json({
        message: "Connection request not found.",
      });
    }

    // checkn if user is authenticated
    if (request.senderId !== userId) {
      return res.status(403).json({
        message: "You are not authorized to cancel this request.",
      });
    }

    // check whether request status is pending
    if (request.status !== "Pending") {
      return res.status(409).json({
        message: "This connection request has already been processed.",
      });
    }
    // delete request record
    const deletedRequest = await prisma.connectionRequest.delete({
      where: {
        id: request.id,
      },
    });

    return res.status(200).json({
      message: "Connection request cancelled successfully.",
      request: deletedRequest,
    });
  } catch (error) {
    console.log("Error in cancelling requests: ", error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// delete account : soft deletion

const deleteAccount = async (req, res) => {
  try {
    const { userId } = req.user;
    //Find the user and verify the account isn't already deleted.
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        isDeleted: true,
      },
    });
    // check for user and isDeleted or not
    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    if (user.isDeleted) {
      return res.status(409).json({
        message: "Account has already been deleted.",
      });
    }
    // Database transaction : provides atomicity (0% or 100%)
    await prisma.$transaction(async (tx) => {
      // 1. Delete refresh tokens
      await tx.refreshToken.deleteMany({
        where: {
          userId,
        },
      });

      // 2. Delete pending connection requests
      await tx.connectionRequest.deleteMany({
        where: {
          OR: [{ senderId: userId }, { receiverId: userId }],
          status: "Pending",
        },
      });
      // Anonymize their profile and mark the account as deleted.
      await tx.user.update({
        where: {
          id: userId,
        },
        data: {
          firstName: "Deleted",
          lastName: "User",
          username: `deleted_user_${userId}`,
          email: `deleted_${userId}@deleted.local`,
          phoneNumber: null,
          googleId: null,
          photoUrl: null,
          bio: null,
          isDeleted: true,
          deletedAt: new Date(),
        },
      });
    });
    const io = req.app.get("io");
    io.in(`user_${userId}`).disconnectSockets(true);
    return res.status(200).json({
      message: "Account deleted successfully.",
    });
  } catch (error) {
    console.log("Error in deleting user's account: ", error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

const getConnectionStatus = async (req, res) => {
  try {
    const { userId } = req.user;
    const otherUserId = Number(req.params.userId);

    if (!Number.isInteger(otherUserId) || otherUserId <= 0) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    if (userId === otherUserId) {
      return res
        .status(400)
        .json({ message: "Cannot check your own connection status." });
    }

    const request = await prisma.connectionRequest.findFirst({
      where: {
        OR: [
          { senderId: userId, receiverId: otherUserId },
          { senderId: otherUserId, receiverId: userId },
        ],
      },
      select: {
        id: true,
        senderId: true,
        receiverId: true,
        status: true,
      },
    });

    return res.status(200).json({
      request,
    });
  } catch (error) {
    console.error("Get connection status error:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};

module.exports = {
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
};
