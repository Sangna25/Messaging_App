import { useEffect, useState } from "react";
import { CalendarCheck, Check, CircleAlert, FolderCheck, LoaderCircle, Trophy } from "lucide-react";
import { getMyWork } from "../../api/task.api";
import "./TaskCards.css";
import "./MyWork.css";

function WorkConstellation() {
  return (
    <svg className="work-constellation" width="100%" height="50" aria-hidden="true">
      <defs>
        <path id="work-star" d="M0 -7 Q1 -1 7 0 Q1 1 0 7 Q-1 1 -7 0 Q-1 -1 0 -7Z" />
      </defs>
      <svg width="100%" height="50" viewBox="0 0 1000 50" preserveAspectRatio="none">
        <polyline
          className="work-sky-line"
          points="18,32 126,13 228,35 384,18 487,30 634,11 751,35 849,17 982,28"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <g className="work-stars">
        <circle cx="1.8%" cy="32" r="3" />
        <use href="#work-star" x="12.6%" y="13" />
        <circle cx="22.8%" cy="35" r="2.5" />
        <use href="#work-star" x="38.4%" y="18" />
        <circle cx="48.7%" cy="30" r="3" />
        <use href="#work-star" x="63.4%" y="11" />
        <circle cx="75.1%" cy="35" r="2.5" />
        <circle cx="84.9%" cy="17" r="3" />
        <use href="#work-star" x="98.2%" y="28" />
      </g>
    </svg>
  );
}

export function MyWork() {
  const [taskGroups, setTaskGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const fetchMyWork = async () => {
      try {
        const data = await getMyWork();
        setTaskGroups(data.taskGroups);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to fetch completed work.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMyWork();
  }, []);

  const completedCount = taskGroups.reduce((total, group) => total + group.tasks.length, 0);

  return (
    <div className="tasks-page my-work">
      <header className="tasks-header work-header">
        <h1>My Work</h1>
        <p>Every little win adds up.</p>
        <WorkConstellation />
      </header>

      {loading && (
        <p className="task-notice" role="status">
          <LoaderCircle size={18} aria-hidden="true" /> Loading...
        </p>
      )}

      {error && (
        <p className="task-notice task-error" role="alert">
          <CircleAlert size={18} aria-hidden="true" /> {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <section className="task-card work-summary">
            <span className="work-trophy"><Trophy size={26} aria-hidden="true" /></span>
            <div>
              <h2>
                <strong>{completedCount}</strong>
                {completedCount === 1 ? "task completed" : "tasks completed"}
              </h2>
              <p>A collection of everything you've accomplished.</p>
            </div>
          </section>
          <h2 className="task-groups-heading">Completed work</h2>
        </>
      )}

      {!loading && !error && taskGroups.length === 0 && (
        <p className="task-notice">
          <FolderCheck size={21} aria-hidden="true" /> No completed work yet.
        </p>
      )}

      <div className="task-grid">
        {!loading &&
          !error &&
          taskGroups.map((group) => (
            <section className="task-card my-work-group" key={group.id}>
              <h3 className="task-group-heading">
                <span className="task-icon"><FolderCheck size={20} aria-hidden="true" /></span>
                <span>{group.title}</span>
                <span className="work-group-count" aria-label={`Completed tasks: ${group.tasks.length}`}>
                  {group.tasks.length}
                </span>
              </h3>

              <div className="my-work-tasks">
                {group.tasks.map((task) => (
                  <div className="my-work-task" key={task.id}>
                    <span className="work-check"><Check size={14} strokeWidth={2.5} aria-hidden="true" /></span>
                    <div>
                      <p className="my-work-task-content">
                        {task.content || task.message?.content || "No content"}
                      </p>
                      {task.completedAt && (
                        <p className="my-work-completed-date">
                          <CalendarCheck size={14} aria-hidden="true" />
                          <time dateTime={task.completedAt}>
                            {new Date(task.completedAt).toLocaleDateString()}
                          </time>
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
      </div>
    </div>
  );
}
