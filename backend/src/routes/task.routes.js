const express = require("express");
const { authenticationToken } = require("../middleware/auth.middleware");
const {
  createTask,
  getMyTasks,
  updateTask,
  updateTaskStatus,
  getMyWork,
  deleteTask,
  getAllTasks,
} = require("../controllers/task.controller");

const taskRouter = express.Router();

taskRouter.use(authenticationToken);

taskRouter.post("/", createTask);
taskRouter.get("/my-tasks", getMyTasks);
taskRouter.patch("/:taskId", updateTask);
taskRouter.patch("/:taskId/status", updateTaskStatus);
taskRouter.get("/my-work", getMyWork);
taskRouter.delete("/:taskId", deleteTask);
taskRouter.get("/all", getAllTasks);

module.exports = taskRouter;
