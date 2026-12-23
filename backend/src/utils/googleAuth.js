const { OAuth2Client } = require("google-auth-library");

// identifies your messaging app to google
// client : not a user or browser but object in our backend that provides Google authentication methods.
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const verifyGoogleToken = async (idToken) => {
  const ticket = await client.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  return ticket.getPayload();
};

// client.verifyIdToken() asks Google's library to verify the token.

// idToken is the token we received from the frontend.

// audience checks that the token was issued for our application.

// await waits for verification to finish.

// ticket holds the verification result.

module.exports = { verifyGoogleToken };
