import api from "./axios";

// Profile
export const getMyProfile = () => api.post("/users/me");

export const updateMyProfile = (data) => api.patch("/users/me", data);

export const getUserProfile = (userId) => api.get(`/users/${userId}`);

export const updateProfilePhoto = (formData) =>
  api.patch("/users/me/photo", formData);
// Search
export const searchUsers = async (query) => {
  const response = await api.get(
    `/users/search?q=${encodeURIComponent(query)}`,
  );
  return response.data;
};
// Connection requests
export const sendConnectionRequest = (userId) =>
  api.post(`/users/requests/${userId}`);

export const getReceivedRequests = () => api.get("/users/requests/received");

export const getSentRequests = () => api.get("/users/requests/sent");

export const getConnectionStatus = async (userId) => {
  const response = await api.get(`/users/requests/status/${userId}`);
  return response.data.request;
};

export const acceptRequest = (requestId) =>
  api.patch(`/users/requests/${requestId}/accept`);

export const rejectRequest = (requestId) =>
  api.patch(`/users/requests/${requestId}/reject`);

export const cancelRequest = (requestId) =>
  api.delete(`/users/requests/${requestId}`);

// Account
export const deleteAccount = () => api.delete("/users/me");
