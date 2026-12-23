import { useContext } from "react";
import { AuthContext } from "./AuthContext";

// custom hook to access value

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("Use Auth must be inside AuthProvider");
  }

  return context;
}
