export const calculateProgress = (tasks = []) => {
  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(
    (task) => task.status === "Completed",
  ).length;

  const percentage =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return {
    totalTasks,
    completedTasks,
    pendingTasks: totalTasks - completedTasks,
    percentage,
  };
};

export const calculateOverallProgress = (taskGroups = []) => {
  // flat map : flatens the map return means array is single for multiple taskgroups too
  const allTasks = taskGroups.flatMap((group) => group.tasks);

  return calculateProgress(allTasks);
};
