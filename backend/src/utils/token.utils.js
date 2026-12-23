const jwt = require("jsonwebtoken");
const crypto = require("crypto");
// creates JWT token containing user's email , sign with secret key and returns token as a string

const generateEmailVerificationToken = (email) => {
  return jwt.sign(
    { email }, // payload
    process.env.EMAIL_VERIFICATION_PASS, // key
    {
      expiresIn: "10m", // options
    },
  );
};

//Payload = Information written on the document.
// Secret = Your private signing key.
// JWT signature = Proof that the document was signed using that key.

// access Token

const generateAccessToken = (user) => {
  return jwt.sign({ userId: user.id }, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: "15m",
  });
};

// user.id will be used by middlewarre

// refresh token

const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString("hex");
};

module.exports = {
  generateEmailVerificationToken,
  generateAccessToken,
  generateRefreshToken,
};

// if otp is correct we generate jwt
// backend verifies token before the next step
// to perform sign up backend needs to know the user is otp verified
//  this helps in distinguishing between new & existing user
