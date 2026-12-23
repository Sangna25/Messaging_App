import { useEffect, useState } from "react";
import {
  createTask,
  deleteTask,
  getAllMyTasks,
  getMyTasks,
  updateTask,
  updateTaskStatus,
} from "../../api/task.api";
import {
  calculateOverallProgress,
  calculateProgress,
} from "../../utils/taskProgress";

import {
  CalendarDays, Check, CircleAlert, ClipboardList, ListTodo, LoaderCircle,
  MessagesSquare, Pencil, Plus, Trash2,
} from "lucide-react";
import "./TaskCards.css";

function MilestoneTrail() {
  return (
    <svg className="milestone-trail" viewBox="0 0 1000 66" aria-hidden="true">
      <path
        className="milestone-path"
        pathLength="1"
        d="M2 54 Q46 41 92 47 C192 60 265 27 360 37 S536 12 638 26 S822 9 912 15 Q954 19 998 6"
      />
      <g className="milestone" transform="translate(92 47)">
        <circle r="12" />
        <path d="m-5 0 3.5 3.5 7-7" />
      </g>
      <g className="milestone" transform="translate(360 37)">
        <circle r="12" />
        <path d="m-5 0 3.5 3.5 7-7" />
      </g>
      <g className="milestone" transform="translate(638 26)">
        <circle r="12" />
        <path d="m-5 0 3.5 3.5 7-7" />
      </g>
      <g className="milestone" transform="translate(912 15)">
        <circle r="11" />
      </g>
    </svg>
  );
}

function TaskProgressBar({ percentage, label }) {
  return (
    <div className="task-progress-bar" role="progressbar" aria-label={label} aria-valuenow={percentage}>
      <span style={{ width: `${percentage}%` }} />
    </div>
  );
}


export function MyTasks() {
  const [taskGroups, setTaskGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [editedTitle, setEditedTitle] = useState("");
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editedContent, setEditedContent] = useState("");
  const [editedDeadline, setEditedDeadline] = useState("");
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskContent, setNewTaskContent] = useState("");
  const [newTaskDeadline, setNewTaskDeadline] = useState("");
  const [allTaskGroups, setAllTaskGroups] = useState([]);
  const [selectedTaskGroupId, setSelectedTaskGroupId] = useState(null);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        // both requests are independent so faster parallel
        const [myTasksData, allTasksData] = await Promise.all([
          getMyTasks(),
          getAllMyTasks(),
        ]);

        setTaskGroups(myTasksData.taskGroups);
        setAllTaskGroups(allTasksData.taskGroups);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to fetch tasks.");
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, []);

  const overallProgress = calculateOverallProgress(allTaskGroups);

  const handleComplete = async (taskId) => {
    try {
      await updateTaskStatus(taskId, "Completed");

      setTaskGroups((prev) =>
        prev
          .map((group) => ({
            ...group,
            tasks: group.tasks.filter((task) => task.id !== taskId),
          }))
          .filter((group) => group.tasks.length > 0),
      );

      setAllTaskGroups((prev) =>
        prev.map((group) => ({
          ...group,
          tasks: group.tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  status: "Completed",
                  completedAt: new Date().toISOString(),
                }
              : task,
          ),
        })),
      );
    } catch (err) {
      console.error("Update task error:", err.response || err);
      setError(err.response?.data?.message || "Failed to update task.");
    }
  };
  const startEditing = (group) => {
    setEditingGroupId(group.id);
    setEditedTitle(group.title);
  };
  const handleSaveTitle = async (group) => {
    if (!editedTitle.trim()) return;

    try {
      await updateTask(group.tasks[0].id, {
        title: editedTitle.trim(),
      });

      setTaskGroups((prev) =>
        prev.map((item) =>
          item.id === group.id ? { ...item, title: editedTitle.trim() } : item,
        ),
      );

      setEditingGroupId(null);
      setEditedTitle("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update group name.");
    }
  };
  const startEditingTask = (task) => {
    setEditingTaskId(task.id);
    setEditedContent(task.content || task.message?.content || "");
    setEditedDeadline(
      task.deadline ? new Date(task.deadline).toISOString().slice(0, 16) : "",
    );
  };
  const handleSaveTask = async (task) => {
    if (!editedContent.trim()) return;

    try {
      const deadline = editedDeadline
        ? new Date(editedDeadline).toISOString()
        : null;

      await updateTask(task.id, {
        content: editedContent.trim(),
        deadline,
      });

      setTaskGroups((prev) =>
        prev.map((group) => ({
          ...group,
          tasks: group.tasks.map((item) =>
            item.id === task.id
              ? {
                  ...item,
                  content: item.message ? item.content : editedContent.trim(),
                  message: item.message
                    ? { ...item.message, content: editedContent.trim() }
                    : item.message,
                  deadline,
                }
              : item,
          ),
        })),
      );
      setEditingTaskId(null);
      setEditedContent("");
      setEditedDeadline("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update task.");
    }
  };
  const handleAddTaskToGroup = (groupId) => {
    setSelectedTaskGroupId(groupId);
    setShowTaskForm(true);
    setError("");
  };
  const handleCreateTask = async () => {
    if (!newTaskContent.trim()) {
      setError("Task content is required.");
      return;
    }

    try {
      await createTask({
        ...(selectedTaskGroupId
          ? { taskGroupId: selectedTaskGroupId }
          : { title: newTaskTitle.trim() || "Untitled" }),
        content: newTaskContent.trim(),
        deadline: newTaskDeadline
          ? new Date(newTaskDeadline).toISOString()
          : null,
      });

      const [myTasksData, allTasksData] = await Promise.all([
        getMyTasks(),
        getAllMyTasks(),
      ]);

      setTaskGroups(myTasksData.taskGroups);
      setAllTaskGroups(allTasksData.taskGroups);

      setNewTaskTitle("");
      setNewTaskContent("");
      setNewTaskDeadline("");
      setSelectedTaskGroupId(null);
      setShowTaskForm(false);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create task.");
    }
  };
  const handleDeleteTask = async (taskId) => {
    try {
      await deleteTask(taskId);

      setTaskGroups((prev) =>
        prev
          .map((group) => ({
            ...group,
            tasks: group.tasks.filter((task) => task.id !== taskId),
          }))
          .filter((group) => group.tasks.length > 0),
      );
      setAllTaskGroups((prev) =>
        prev
          .map((group) => ({
            ...group,
            tasks: group.tasks.filter((task) => task.id !== taskId),
          }))
          .filter((group) => group.tasks.length > 0),
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete task.");
    }
  };
  if (loading) return (
    <p className="task-notice" role="status">
      <LoaderCircle size={18} aria-hidden="true" /> Loading tasks...
    </p>
  );

  return (
    <div className="tasks-page">
      <header className="tasks-header">
        <h1>My Tasks</h1>
        <p>Small steps. Meaningful progress.</p>
        <button
          className="task-primary"
          onClick={() => {
            setSelectedTaskGroupId(null);
            setShowTaskForm(true);
          }}
        >
          <Plus size={18} aria-hidden="true" /> New Task
        </button>
        <MilestoneTrail />
      </header>

      {error && (
        <p className="task-notice task-error" role="alert">
          <CircleAlert size={18} aria-hidden="true" /> {error}
        </p>
      )}

      {showTaskForm && (
        <div className="task-card task-form task-create" role="group" aria-label="New task">
          {!selectedTaskGroupId && (
            <input
              autoFocus
              aria-label="Task group title"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Task group title"
            />
          )}

          <input
            autoFocus={Boolean(selectedTaskGroupId)}
            aria-label="Task content"
            value={newTaskContent}
            onChange={(e) => setNewTaskContent(e.target.value)}
            placeholder="Task content"
          />

          <label className="task-date-field">
            <CalendarDays size={16} aria-hidden="true" />
            <input
              type="datetime-local"
              aria-label="Task deadline"
              value={newTaskDeadline}
              onChange={(e) => setNewTaskDeadline(e.target.value)}
            />
          </label>

          <div className="task-form-actions">
            <button className="task-primary" onClick={handleCreateTask}>Save</button>
            <button
              onClick={() => {
                setShowTaskForm(false);
                setNewTaskTitle("");
                setNewTaskContent("");
                setNewTaskDeadline("");
                setError("");
                setSelectedTaskGroupId(null);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <section className="task-card task-overview">
        <div className="task-summary">
          <h2>Overall progress</h2>
          <p className="task-total">
            {overallProgress.completedTasks} <span>/ {overallProgress.totalTasks} tasks completed</span>
          </p>
          <p>Every completed task counts.</p>
          <TaskProgressBar label="Overall progress" percentage={overallProgress.percentage} />
        </div>
        <div className="task-ring" aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="44" />
            <circle
              cx="50" cy="50" r="44" pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 - overallProgress.percentage}
              transform="rotate(-90 50 50)"
            />
          </svg>
          <strong>{overallProgress.percentage}%</strong>
        </div>
        <dl className="task-stats">
          <div><dt>Total Tasks</dt><dd>{overallProgress.totalTasks}</dd></div>
          <div><dt>Completed</dt><dd>{overallProgress.completedTasks}</dd></div>
          <div><dt>Pending</dt><dd>{overallProgress.pendingTasks}</dd></div>
        </dl>
      </section>

      <h2 className="task-groups-heading">Your task groups</h2>
      {taskGroups.length === 0 && (
        <p className="task-notice"><ClipboardList size={21} aria-hidden="true" /> No pending tasks.</p>
      )}
      <div className="task-grid">
        {taskGroups.map((group) => {
          const groupProgress = calculateProgress(
            allTaskGroups.find((item) => item.id === group.id)?.tasks || [],
          );
          const GroupIcon = group.conversation ? MessagesSquare : ListTodo;
          const canRename = !group.conversation || group.conversation.type === "Private";
          return (
            <section className="task-card task-group" key={group.id}>
              {editingGroupId === group.id ? (
                <div className="task-form" role="group" aria-label="Rename task group">
                  <input
                    aria-label="Task group title"
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                    placeholder="Task group title"
                  />
                  <div className="task-form-actions">
                    <button className="task-primary" onClick={() => handleSaveTitle(group)}>Save</button>
                    <button
                      onClick={() => {
                        setEditingGroupId(null);
                        setEditedTitle("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <h3 className="task-group-heading">
                  <span className={group.conversation ? "task-icon from-chat" : "task-icon"}>
                    <GroupIcon size={20} aria-hidden="true" />
                  </span>
                  <button
                    className="task-title"
                    disabled={!canRename}
                    title={canRename ? "Rename task group" : undefined}
                    aria-label={canRename ? `Rename task group: ${group.title}` : undefined}
                    onClick={() => {
                      if (
                        !group.conversation ||
                        group.conversation.type === "Private"
                      ) {
                        startEditing(group);
                      }
                    }}
                  >
                    <span>{group.title}</span>
                    <Pencil size={15} aria-hidden="true" />
                  </button>
                </h3>
              )}

              <div className="task-group-progress">
                <p>
                  <span>{groupProgress.completedTasks} / {groupProgress.totalTasks} completed</span>
                  <strong>{groupProgress.percentage}%</strong>
                </p>
                <TaskProgressBar label={group.title} percentage={groupProgress.percentage} />
              </div>

              {group.tasks.map((task) => (
                <div className="task-entry" key={task.id}>
                  {editingTaskId === task.id ? (
                    <div className="task-form" role="group" aria-label="Edit task">
                      <input
                        aria-label="Task content"
                        value={editedContent}
                        onChange={(e) => setEditedContent(e.target.value)}
                        placeholder="Task content"
                      />
                      <label className="task-date-field">
                        <CalendarDays size={16} aria-hidden="true" />
                        <input
                          type="datetime-local"
                          aria-label="Task deadline"
                          value={editedDeadline}
                          onChange={(e) => setEditedDeadline(e.target.value)}
                        />
                      </label>
                      <div className="task-form-actions">
                        <button className="task-primary" onClick={() => handleSaveTask(task)}>Save</button>
                        <button
                          onClick={() => {
                            setEditingTaskId(null);
                            setEditedContent("");
                            setEditedDeadline("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="task-row">
                      <label className="task-check">
                        <input
                          type="checkbox"
                          aria-label={`Complete task: ${task.content || task.message?.content}`}
                          title="Mark complete"
                          checked={task.status === "Completed"}
                          onChange={() => handleComplete(task.id)}
                        />
                        <Check size={14} aria-hidden="true" />
                      </label>
                      <div className="task-detail">
                        <span>{task.content || task.message?.content}</span>
                        {task.deadline && (
                          <span className="task-deadline">
                            <CalendarDays size={14} aria-hidden="true" />
                            <time dateTime={task.deadline}>{new Date(task.deadline).toLocaleString()}</time>
                          </span>
                        )}
                      </div>
                      <div className="task-actions">
                        <button
                          aria-label={`Edit task: ${task.content || task.message?.content}`}
                          title="Edit task"
                          onClick={() => startEditingTask(task)}
                        >
                          <Pencil size={15} aria-hidden="true" />
                        </button>
                        <button
                          className="task-delete"
                          aria-label={`Delete task: ${task.content || task.message?.content}`}
                          title="Delete task"
                          onClick={() => handleDeleteTask(task.id)}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {!group.conversation && (
                <button className="task-add" onClick={() => handleAddTaskToGroup(group.id)}>
                  <Plus size={16} aria-hidden="true" /> Add Task
                </button>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
