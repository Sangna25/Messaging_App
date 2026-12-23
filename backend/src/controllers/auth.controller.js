const { randomInt, createHmac } = require("crypto");
const crypto = require("crypto");
const { prisma } = require("../config/prisma");
const { sendEmail } = require("../services/email.service");
const {
  generateEmailVerificationToken,
  generateAccessToken,
  generateRefreshToken,
} = require("../utils/token.utils");

const jwt = require("jsonwebtoken");
const { verifyGoogleToken } = require("../utils/googleAuth");

// configures how the cookie should be stored in browser
const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/auth",
};
const hashOTP = (otp) => {
  // digest : final o/p of hash & hex hexadecimal rep
  // otp directly converted to hashOtp
  return createHmac("sha256", process.env.OTP_SECRET).update(otp).digest("hex");
};
const sendOTP = async (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  if (
    !email ||
    !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)
  ) {
    return res.status(400).json({ message: "Invalid Email address." });
  }

  try {
    // check existing OTP record
    const existingOTP = await prisma.oTPVerification.findUnique({
      where: {
        email: email,
      },
    });

    if (
      existingOTP &&
      Date.now() - existingOTP.lastSentAt.getTime() < 60 * 1000
    ) {
      return res.status(429).json({
        message: "Please wait before requesting another OTP.",
      });
    }

    // generate 6 digit otp
    const otp = randomInt(100000, 1000000).toString();

    // hash function called before storing
    const otpHash = hashOTP(otp);

    // store otp and expiry
    //upsert : update + create : where +update if not then create
    await prisma.oTPVerification.upsert({
      where: {
        email: email,
      },
      update: {
        otpHash: otpHash,
        attempts: 0,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        lastSentAt: new Date(),
        verifiedAt: null,
      },
      create: {
        email: email,
        otpHash: otpHash,
        attempts: 0,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        lastSentAt: new Date(),
        verifiedAt: null,
      },
    });
    try {
      console.log("About to send email...");
      await sendEmail(email, otp);
      console.log("Email sent successfully!");
      return res.status(200).json({
        message: "OTP sent successfully",
      });
    } catch (emailError) {
      console.error("Email sending failed:", emailError);

      // Remove OTP if email delivery fails
      await prisma.oTPVerification.deleteMany({
        where: { email },
      });

      return res.status(502).json({
        message: "Failed to send OTP email. Please try again.",
      });
    }
  } catch (error) {
    console.error("Error occurred in database :", error);
    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

const verifyOTP = async (req, res) => {
  const { otp } = req.body;
  const email = req.body.email?.trim().toLowerCase();
  if (
    !email ||
    !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email) ||
    !otp ||
    !/^[0-9]{6}$/.test(otp)
  ) {
    return res.status(400).json({ message: "Invalid Email address or OTP" });
  }
  try {
    const storedOTP = await prisma.oTPVerification.findUnique({
      where: {
        email: email,
      },
    });

    // check if stored otp or not
    if (!storedOTP) {
      return res.status(400).json({
        message: "No OTP found. Please request a new one",
      });
    }
    const submittedHash = hashOTP(otp);

    // Check if otp has expired or not
    if (Date.now() > storedOTP.expiresAt.getTime()) {
      // checks if the its more than 5 mins
      // delete since expired
      await prisma.oTPVerification.delete({
        where: {
          email: email,
        },
      });

      return res.status(400).json({
        message: "OTP has expired. Please request a new one.",
      });
    }

    // check if too many attempts
    if (storedOTP.attempts >= 5) {
      await prisma.oTPVerification.delete({
        where: {
          email: email,
        },
      });
      return res.status(429).json({
        message: "Too many attempts.Please request a new OTP.",
      });
    }

    // check if the otp is stored or not
    if (storedOTP.otpHash !== submittedHash) {
      await prisma.oTPVerification.update({
        where: {
          email: email,
        },
        data: {
          attempts: {
            increment: 1, // builtin property for multiply, add, sub
          },
        },
      });
      return res.status(400).json({
        message: "Incorrect OTP.",
      });
    }

    // otp is correct
    await prisma.oTPVerification.delete({
      where: {
        email: email,
      },
    });
    const user = await prisma.user.findUnique({
      where: {
        email: email,
      },
    });
    // token generated before sign up and loggin since We want to give both users proof of that verification.
    const verificationToken = generateEmailVerificationToken(email);

    return res.status(200).json({
      message: "OTP Verified Successfully",
      isNewUser: !user, // returns null | object so if new user null
      verificationToken, // proved that otp is verified
    });
  } catch (error) {
    console.error("database error : ", error);
    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

// Receive the verification token and user's name.

// Verify the token.

// Check that the email does not already belong to an account.

// Create the user in PostgreSQL.

// Generate authentication tokens.

const signup = async (req, res) => {
  const firstName = req.body.firstName?.trim();
  const lastName = req.body.lastName?.trim();
  const username = req.body.username?.trim();
  const { verificationToken } = req.body;
  if (!firstName || !lastName || !username || !verificationToken) {
    return res.status(400).json({
      message:
        "FirstName,lastName, username  & Verification Token are required",
    });
  }
  try {
    //verify : Checking the signature and expiry.
    const decoded = jwt.verify(
      verificationToken,
      process.env.EMAIL_VERIFICATION_PASS,
    );
    const email = decoded.email;
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });
    // 409 : conflict cant process req
    if (existingUser) {
      return res.status(409).json({
        message: "User already exists. Please log in .",
      });
    }
    // if new user

    const newUser = await prisma.user.create({
      data: {
        firstName,
        lastName,
        username,
        email,
      },
    });

    const accessToken = generateAccessToken(newUser);
    // refresh token
    const refreshToken = generateRefreshToken();

    // Hash refresh token before storing it
    const tokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    // Store hashed refresh token in database
    await prisma.refreshToken.create({
      data: {
        tokenHash,
        userId: newUser.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    res.cookie("refreshToken", refreshToken, refreshCookieOptions); // og token as cookie stored in browser
    return res.status(200).json({
      message: "Account created successfully.",
      user: {
        id: newUser.id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        username: newUser.username,
        email: newUser.email,
        bio: newUser.bio,
        photoUrl: newUser.photoUrl,
        phoneNumber: newUser.phoneNumber,
      },
      accessToken, // imp :authentication token
    });
  } catch (error) {
    console.error("Signup error : ", error);
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        message: "Invalid or expired verification token",
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "Username already exists. Please choose another one.",
      });
    }
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// login : we will get verificationtoken , then get the user same as signup, if !existing user then please sign up and else we will get user then call the access token directly

const login = async (req, res) => {
  const { verificationToken } = req.body;
  if (!verificationToken) {
    return res.status(400).json({
      message: " verification token required.",
    });
  }
  // if token exists
  try {
    const decoded = jwt.verify(
      verificationToken,
      process.env.EMAIL_VERIFICATION_PASS,
    );
    const email = decoded.email; // actual email from payload
    const existingUser = await prisma.user.findUnique({
      where: {
        email: email,
      },
    });
    if (!existingUser) {
      return res.status(404).json({
        message: "No user found found.Please sign up first.",
      });
    }
    if (existingUser.isDeleted) {
      return res.status(403).json({
        message: "This account has been deleted.",
      });
    }
    const accessToken = generateAccessToken(existingUser);
    const refreshToken = generateRefreshToken();

    // tokenhash for db
    const tokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    await prisma.refreshToken.create({
      data: {
        tokenHash,
        userId: existingUser.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    res.cookie("refreshToken", refreshToken, refreshCookieOptions); //Send the original refresh token through an HttpOnly cookie.
    return res.status(200).json({
      message: "Logged in successfully.",
      user: {
        id: existingUser.id,
        firstName: existingUser.firstName,
        lastName: existingUser.lastName,
        username: existingUser.username,
        email: existingUser.email,
        bio: existingUser.bio,
        photoUrl: existingUser.photoUrl,
        phoneNumber: existingUser.phoneNumber,
      },
      accessToken, // imp :authentication token
    });
  } catch (error) {
    console.error("Login error:", error);

    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        message: "Invalid or expired verification token.",
      });
    }

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// getMe : to make user remember : getMe function is to fetch users profile from db
const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.user.userId,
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
        isDeleted: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }
    return res.status(200).json({
      message: "User found",
      user: user,
    });
  } catch (error) {
    console.error("Error in GetMe :", error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// if accesstoken got expired it refreshes
const refreshAccessToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({
        message: "Refresh token required.Please login again.",
      });
    }

    // db stored tokenhash
    const tokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    const storedToken = await prisma.refreshToken.findUnique({
      where: {
        tokenHash,
      },
    });

    if (!storedToken) {
      return res.status(401).json({
        message: " Invalid refresh token.",
      });
    }

    // token expired
    if (storedToken.expiresAt <= new Date()) {
      await prisma.refreshToken.delete({
        where: {
          id: storedToken.id,
        },
      });
      return res.status(401).json({
        message: "Refresh token expired. Please login again.",
      });
    }
    // if not expired

    const user = await prisma.user.findUnique({
      where: {
        id: storedToken.userId,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    // check if deleted or not
    if (user.isDeleted) {
      return res.status(403).json({
        message: "This account has been deleted.",
      });
    }
    // generate new accesstoken since user exists

    const accessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken();

    const newTokenHash = crypto
      .createHash("sha256")
      .update(newRefreshToken)
      .digest("hex");

    // Save new token and delete old token atomically
    await prisma.$transaction(async (tx) => {
      await tx.refreshToken.create({
        data: {
          tokenHash: newTokenHash,
          userId: user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      await tx.refreshToken.delete({
        where: {
          id: storedToken.id,
        },
      });
    });

    // Send new refresh token as HttpOnly cookie
    res.cookie("refreshToken", newRefreshToken, refreshCookieOptions);

    return res.status(200).json({
      message: "Access token refreshed successfully",
      accessToken,
    });
  } catch (error) {
    console.error("Refresh token error:", error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// generate random username
const generateUsername = async (name) => {
  const base = name.toLowerCase().replace(/[^a-z0-9]/g, "");

  let username;

  do {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    username = `${base}_${suffix}`;
  } while (
    await prisma.user.findUnique({
      where: { username },
    })
  );

  return username;
};

const googleLogin = async (req, res) => {
  const { idToken } = req.body; // google token received and sent from google to front then to back
  if (!idToken) {
    return res.status(400).json({
      message: "Google ID token is required.",
    });
  }
  try {
    const googleUser = await verifyGoogleToken(idToken);
    // email_verified returned by payload of google
    if (!googleUser.email_verified) {
      return res.status(401).json({
        message: "Google email is not verified.",
      });
    }

    // check whether acc already exists or not
    const existingUser = await prisma.user.findUnique({
      where: {
        googleId: googleUser.sub,
      },
    });

    if (existingUser) {
      // existing user then log in
      // same logic as login

      if (existingUser.isDeleted) {
        return res.status(403).json({
          message: "This account has been deleted.",
        });
      }

      const accessToken = generateAccessToken(existingUser);
      const refreshToken = generateRefreshToken();

      const tokenHash = crypto
        .createHash("sha256")
        .update(refreshToken)
        .digest("hex");

      await prisma.refreshToken.create({
        data: {
          tokenHash,
          userId: existingUser.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });
      res.cookie("refreshToken", refreshToken, refreshCookieOptions);
      return res.status(200).json({
        message: "Logged in successfully.",
        user: {
          id: existingUser.id,
          firstName: existingUser.firstName,
          lastName: existingUser.lastName,
          username: existingUser.username,
          email: existingUser.email,
          bio: existingUser.bio, // use newUser.bio in the second object
          photoUrl: existingUser.photoUrl, // use newUser.photoUrl
          phoneNumber: existingUser.phoneNumber, // use newUser.phoneNumber
        },
        accessToken,
      });
    }

    // if new user
    //The email already belongs to an OTP-based account or Completely new user.
    const emailUser = await prisma.user.findUnique({
      where: {
        email: googleUser.email,
      },
    });
    if (emailUser) {
      return res.status(409).json({
        message:
          "An account with this email already exists. Please log in using your existing method first.",
      });
    }
    // new user completely: only runs when no existing and email user
    const username = await generateUsername(
      googleUser.given_name || googleUser.email.split("@")[0],
    );

    const newUser = await prisma.user.create({
      data: {
        googleId: googleUser.sub,
        email: googleUser.email,
        firstName: googleUser.given_name || "",
        lastName: googleUser.family_name || "",
        username,
        photoUrl: googleUser.picture || null,
      },
    });

    // token generated same done for login
    const accessToken = generateAccessToken(newUser);
    const refreshToken = generateRefreshToken();

    const tokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    await prisma.refreshToken.create({
      data: {
        tokenHash,
        userId: newUser.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    res.cookie("refreshToken", refreshToken, refreshCookieOptions);
    return res.status(201).json({
      message: "Google account created successfully.",
      user: {
        id: newUser.id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        username: newUser.username,
        email: newUser.email,
        bio: newUser.bio,
        photoUrl: newUser.photoUrl,
        phoneNumber: newUser.phoneNumber,
      },
      accessToken,
    });
  } catch (error) {
    console.error("Google login error:", error);

    if (
      error.message?.includes("Token used too late") ||
      error.message?.includes("Invalid token")
    ) {
      return res.status(401).json({
        message: "Invalid or expired Google token.",
      });
    }

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

//Logout
const logOut = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      const tokenHash = crypto
        .createHash("sha256")
        .update(refreshToken)
        .digest("hex");

      await prisma.refreshToken.deleteMany({
        where: {
          tokenHash,
        },
      });
    }
    // Clear the refresh-token cookie in browser regardless
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/auth",
    });
    return res.status(200).json({
      message: "Logged out successfully.",
    });
  } catch (error) {
    console.log("Error in Logout : ", error);
    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};
module.exports = {
  sendOTP,
  verifyOTP,
  signup,
  login,
  getMe,
  refreshAccessToken,
  googleLogin,
  logOut,
};

// OTP verification and login/signup are two separate HTTP requests.
// And because HTTP is stateless, the backend doesn't automatically remember that the user successfully verified their OTP in the previous request.
//Request 1: User submits OTP → backend verifies it and issues a temporary verification token.
// Request 2: User sends that token to signup/login → backend verifies the token and proceeds.
// After successful signup/login: Backend issues the actual authentication token.
