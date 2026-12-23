import api from "./axios";

// Create a task
export const createTask = async (data) => {
  const response = await api.post("/tasks", data);
  return response.data;
};

// Fetch pending tasks
export const getMyTasks = async () => {
  const response = await api.get("/tasks/my-tasks");
  return response.data;
};

// Edit a task or its group title
export const updateTask = async (taskId, data) => {
  const response = await api.patch(`/tasks/${taskId}`, data);
  return response.data;
};

// Update task status
export const updateTaskStatus = async (taskId, status) => {
  const response = await api.patch(`/tasks/${taskId}/status`, {
    status,
  });
  return response.data;
};

// Fetch completed tasks
export const getMyWork = async () => {
  const response = await api.get("/tasks/my-work");
  return response.data;
};

// Delete a task
export const deleteTask = async (taskId) => {
  const response = await api.delete(`/tasks/${taskId}`);
  return response.data;
};

// Get all Tasks
export const getAllMyTasks = async () => {
  const response = await api.get("/tasks/all");
  return response.data;
};
