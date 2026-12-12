import axios from "axios";

// All backend calls go through the Next.js proxy, which attaches the JWT cookie.
const api = axios.create({ baseURL: "/api/proxy" });

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export function errorMessage(error: unknown, fallback = "Something went wrong.") {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (data && typeof data === "object") {
      if ("detail" in data) return String(data.detail);
      const first = Object.values(data)[0];
      if (Array.isArray(first) && first.length) return String(first[0]);
    }
    if (!error.response) return "Could not reach the server.";
  }
  return fallback;
}

export default api;
