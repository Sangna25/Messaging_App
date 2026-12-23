import api from "./axios";

export const sendOTP = (email) => {
  return api.post("/auth/send-otp", { email });
};

// Verify OTP

export const verifyOTP = (email, otp) => {
  return api.post("/auth/verify-otp", { email, otp });
};

// Register

export const signup = (userData) => {
  return api.post("/auth/sign-up", userData);
};

// Login existing user
export const login = (verificationToken) => {
  return api.post("/auth/login", { verificationToken });
};

// Google Login
export const googleLogin = (idToken) => {
  return api.post("/auth/google", { idToken });
};

//Refresh access Token

export const refreshAccessToken = (refreshToken) => {
  return api.post("/auth/refresh", { refreshToken });
};

// Logout

export const logout = (refreshToken) => {
  return api.post("/auth/logout", { refreshToken });
};

// Get current user
export const getMe = (accessToken) => {
  return api.get("/auth/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
};
