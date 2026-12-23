import api from "./axios";

// Private conversations
export const createPrivateConversation = async (userId) => {
  const response = await api.post(`/conversations/private/${userId}`);
  return response.data;
};

// Group conversations
export const createGroupConversation = async (data) => {
  const response = await api.post("/conversations/group", data);
  return response.data;
};

// Join a group using invite code
export const joinGroup = async (data) => {
  const response = await api.post("/conversations/join", data);
  return response.data;
};

// Fetch all conversations
export const getAllConversations = async () => {
  const response = await api.get("/conversations");
  return response.data;
};

// filter by category
export const getConversationsByCategory = async (category) => {
  const response = await api.get("/conversations/category", {
    params: { category },
  });

  return response.data;
};
// Update group name and/or photo
export const updateGroup = async (conversationId, data) => {
  const response = await api.patch(
    `/conversations/${conversationId}/name`,
    data,
  );
  return response.data;
};

// Regenerate group invite code
export const regenerateInviteCode = async (conversationId) => {
  const response = await api.patch(
    `/conversations/${conversationId}/invite-code`,
  );
  return response.data;
};

// Leave a group
export const leaveGroup = async (conversationId) => {
  const response = await api.delete(`/conversations/${conversationId}/leave`);
  return response.data;
};

// Transfer group admin rights
export const transferAdmin = async (conversationId, data) => {
  const response = await api.patch(
    `/conversations/${conversationId}/admin`,
    data,
  );
  return response.data;
};

// Delete a group
export const deleteGroup = async (conversationId) => {
  const response = await api.delete(`/conversations/${conversationId}`);
  return response.data;
};
