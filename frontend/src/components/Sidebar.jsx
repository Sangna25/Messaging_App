import { NavLink } from "react-router-dom";
import {
  BriefcaseBusiness,
  ListTodo,
  LogOut,
  MessageCircle,
  UserRound,
  Users,
} from "lucide-react";
import { useAuth } from "../Context/useAuth";

const navItems = [
  { name: "Inbox", path: "/", icon: MessageCircle },
  { name: "Connections", path: "/connections", icon: Users },
  { name: "My Tasks", path: "/tasks", icon: ListTodo },
  { name: "My Work", path: "/work", icon: BriefcaseBusiness },
  { name: "Profile", path: "/profile", icon: UserRound },
];

export default function Sidebar() {
  const { logout } = useAuth();

  return (
    <aside className="sidebar" aria-label="Primary navigation">
      <nav className="sidebar-nav">
        {navItems.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/"}
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
            aria-label={name}
            title={name}
          >
            <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
            <span>{name}</span>
          </NavLink>
        ))}
      </nav>

      <button className="logout-btn" onClick={logout} aria-label="Log out" title="Log out">
        <LogOut size={19} strokeWidth={1.8} aria-hidden="true" />
        <span>Log out</span>
      </button>
    </aside>
  );
}
