const jwt = require("jsonwebtoken");
const { prisma } = require("../config/prisma");

const authenticationToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Access token is required.",
    });
  }

  const token = authHeader.split(" ")[1];

  let decoded;

  // Step 1: Verify JWT
  try {
    decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
  } catch (error) {
    console.log("JWT error:", error.message);
    return res.status(401).json({
      message: "Invalid or expired access token.",
    });
  }

  // Step 2: Check user in database
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: decoded.userId,
      },
      select: {
        id: true,
        isDeleted: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        message: "User not found.",
      });
    }

    if (user.isDeleted) {
      return res.status(403).json({
        message: "This account has been deleted.",
      });
    }

    // Step 3: Allow request to continue
    req.user = decoded;
    return next();
  } catch (error) {
    console.log("Authentication database error:", error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

module.exports = { authenticationToken };
