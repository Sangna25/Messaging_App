import ReactDOM from "react-dom/client";
import { GoogleOAuthProvider } from "@react-oauth/google";
import "./index.css";

import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Routes } from "./Routes.jsx";
import { AuthProvider } from "./Context/AuthContext.jsx";

const router = createBrowserRouter(Routes);
console.log(import.meta.env.VITE_GOOGLE_CLIENT_ID);
ReactDOM.createRoot(document.getElementById("root")).render(
  <AuthProvider>
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
      <RouterProvider router={router} />
    </GoogleOAuthProvider>
  </AuthProvider>,
);

// GoogleoAuthProvider : It makes the Google authentication functionality available to components inside it
