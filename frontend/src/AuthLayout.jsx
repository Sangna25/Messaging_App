import { Outlet } from "react-router-dom";
import { ConnectedCity } from "./components/ConnectedCity";
import "./styles/authLayout.css";

export function AuthLayout() {
  return (
    <div className="auth-layout-container">
      <aside className="auth-visual">
        <ConnectedCity />
      </aside>

      <main className="auth-main">
        <div className="auth-form-container">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default AuthLayout;
