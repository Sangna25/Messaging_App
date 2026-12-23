import {
  useState,
  createContext,
  useEffect,
  useCallback,
  useContext,
} from "react";
import { setClearAuthSession } from "../api/axios";
import { setAccessToken as setAxiosAccessToken } from "../api/axios";
import { refreshAccessToken, getMe } from "../api/auth.api";
export const AuthContext = createContext(null); // default value
import { logout as logoutApi } from "../api/auth.api";
import { socket } from "../socket/socket";
export function AuthProvider({ children }) {
  // managing authentication states

  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true); // no premature redirects

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const response = await refreshAccessToken();
        const accessToken = response.data.accessToken;

        const userResponse = await getMe(accessToken);

        setSession({
          user: userResponse.data.user,
          accessToken,
        });
      } catch (error) {
        console.log("Session restoration failed:", {
          status: error.response?.status,
          data: error.response?.data,
          message: error.message,
        });

        clearSession();
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  // provide latest access token to socket
  useEffect(() => {
    if (isLoading || !accessToken) return;

    socket.auth = { token: accessToken };
    socket.connect();

    // cleanup function when dependency changes
    return () => {
      socket.disconnect();
    };
  }, [accessToken, isLoading]);

  // set all tokens in one function
  const setSession = ({ user, accessToken }) => {
    console.log("Setting session:", { user, accessToken });
    setUser(user);
    setAccessToken(accessToken);
    setAxiosAccessToken(accessToken); // Axios variable
  };

  // clear during logout
  const clearSession = useCallback(() => {
    console.log("Clearing session");
    setUser(null);
    setAccessToken(null);
    setAxiosAccessToken(null); // Axios variable
  }, []);

  // logout

  const logout = async () => {
    try {
      await logoutApi();
    } catch (error) {
      console.error("Logout failed: ", error);
    } finally {
      clearSession();
    }
  };

  // make it available to axios
  useEffect(() => {
    setClearAuthSession(clearSession);
  }, [clearSession]);

  // value that needs to be provided to children

  const value = {
    user,
    accessToken,
    isLoading,
    logout,
    isAuthenticated: Boolean(user && accessToken),
    setSession,
    clearSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
