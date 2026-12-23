import axios from "axios";

let accessToken = null;
//refreshPromise = One shared refresh operation that multiple failed requests can wait for instead of starting their own.
let refreshPromise = null;
export const setAccessToken = (token) => {
  accessToken = token;
};

let clearAuthSession = () => {};

export const setClearAuthSession = (callback) => {
  clearAuthSession = callback;
};
// preconfigured axios instance
const api = axios.create({
  baseURL: "http://localhost:3000",
  withCredentials: true, // include and accepts cookie during cors
});

api.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// if returns 401 : expired token then respnse interceptor will refresh token

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      try {
        // Start refreshing only if no refresh is already running
        if (!refreshPromise) {
          refreshPromise = axios
            .post(
              "http://localhost:3000/auth/refresh",
              {},
              { withCredentials: true },
            )
            .then((response) => response.data.accessToken)
            .finally(() => {
              refreshPromise = null;
            });
        }

        // All failed requests wait for the same refresh
        const newAccessToken = await refreshPromise;

        setAccessToken(newAccessToken);

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        return api(originalRequest);
      } catch (refreshError) {
        clearAuthSession();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
