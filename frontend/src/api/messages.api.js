import api from "./axios";

// Send a message
export const sendMessage = async (conversationId, data) => {
  const response = await api.post(`/messages/${conversationId}`, data);
  return response.data;
};

// Fetch all messages in a conversation
export const getAllMessages = async (conversationId) => {
  const response = await api.get(`/messages/${conversationId}`);
  return response.data;
};

// Edit a message
export const editMessage = async (messageId, data) => {
  const response = await api.patch(`/messages/${messageId}`, data);
  return response.data;
};

// Delete a message
export const deleteMessage = async (messageId) => {
  const response = await api.delete(`/messages/${messageId}`);
  return response.data;
};
