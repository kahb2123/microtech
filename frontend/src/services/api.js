import axios from "axios";

const configuredApiRoot = (import.meta.env.VITE_API_URL || "http://localhost:5000")
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const API = axios.create({
  baseURL: `${configuredApiRoot}/api`,
  headers: { "Content-Type": "application/json" },
});

API.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response && err.response.status === 401) {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");
      delete API.defaults.headers.common["Authorization"];
      if (window.location.pathname !== "/admin/login" && window.location.pathname !== "/staff/login") {
        window.location.href = window.location.pathname.startsWith("/staff") ? "/staff/login" : "/admin/login";
      }
    }
    return Promise.reject(err);
  }
);

export const setToken = (token) => { sessionStorage.setItem("token", token); API.defaults.headers.common["Authorization"] = `Bearer ${token}`; };
export const clearToken = () => { sessionStorage.removeItem("token"); delete API.defaults.headers.common["Authorization"]; };

export default API;
