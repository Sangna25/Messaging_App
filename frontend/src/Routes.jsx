import App from "./App";
import { ErrorPage } from "./pages/app/ErrorPage";

import { Login } from "./pages/auth/Login";
import { Signup } from "./pages/auth/Signup";

import { Inbox } from "./pages/app/Inbox";
import { Connections } from "./pages/app/Connections";
import { MyTasks } from "./pages/app/MyTasks";
import { MyWork } from "./pages/app/MyWork";
import { Profile } from "./pages/app/Profile";
import { UserProfile } from "./pages/app/UserProfile";

import AuthLayout from "./AuthLayout";
import { ProtectedRoutes } from "./components/ProtectedRoutes";
import { GuestRoutes } from "./components/GuestRoutes";

export const Routes = [
  {
    element: <GuestRoutes />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: "/login", element: <Login /> },
          { path: "/register", element: <Signup /> },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoutes />,
    children: [
      {
        path: "/",
        element: <App />,
        errorElement: <ErrorPage />,
        children: [
          {
            index: true,
            element: <Inbox />,
          },
          {
            path: "connections",
            element: <Connections />,
          },
          {
            path: "tasks",
            element: <MyTasks />,
          },
          {
            path: "work",
            element: <MyWork />,
          },
          {
            path: "profile",
            element: <Profile />,
          },
          {
            path: "users/:id",
            element: <UserProfile />,
          },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <ErrorPage />,
  },
];
