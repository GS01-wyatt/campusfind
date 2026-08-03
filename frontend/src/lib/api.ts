import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true, // needed so the httpOnly refreshToken + csrfToken cookies are sent
});

const readCookie = (name: string): string | null => {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("cf_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // The refresh/logout endpoints are cookie-driven and CSRF-protected
  // (double-submit cookie pattern) — attach the matching header automatically.
  if (config.url?.includes("/auth/refresh") || config.url?.includes("/auth/logout")) {
    const csrfToken = readCookie("csrfToken");
    if (csrfToken) config.headers["X-CSRF-Token"] = csrfToken;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = async (): Promise<string | null> => {
  if (!refreshPromise) {
    refreshPromise = api
      .post("/auth/refresh")
      .then((res) => {
        localStorage.setItem("cf_token", res.data.token);
        return res.data.token as string;
      })
      .catch(() => {
        localStorage.removeItem("cf_token");
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    const isAuthEndpoint = original?.url?.includes("/auth/login") || original?.url?.includes("/auth/register") || original?.url?.includes("/auth/refresh");

    // On a 401 (expired access token), try exactly one silent refresh + retry
    // before giving up — this is what keeps a user logged in across the
    // 15-minute access-token lifetime without forcing a re-login.
    if (err.response?.status === 401 && !original._retried && !isAuthEndpoint) {
      original._retried = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      }
      localStorage.removeItem("cf_token");
    }
    return Promise.reject(err);
  }
);

export const getErrorMessage = (err: unknown): string => {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.message || err.message || "Something went wrong.";
  }
  return "Something went wrong.";
};
