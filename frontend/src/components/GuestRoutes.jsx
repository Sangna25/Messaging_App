import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../Context/useAuth";

export function GuestRoutes() {
  const { isAuthenticated, isLoading } = useAuth();
  console.log("GuestRoutes rendered", {
    isAuthenticated,
    isLoading,
  });
  if (isLoading) return <p>Loading...</p>;

  if (isAuthenticated) {
    console.log("GuestRoutes: redirecting to home");
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
