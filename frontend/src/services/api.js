import axios from "axios";

const API = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response && err.response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (window.location.pathname !== "/admin/login" && window.location.pathname !== "/staff/login") {
        window.location.href = window.location.pathname.startsWith("/staff") ? "/staff/login" : "/admin/login";
      }
    }
    return Promise.reject(err);
  }
);

export const setToken = (token) => { localStorage.setItem("token", token); API.defaults.headers.common["Authorization"] = `Bearer ${token}`; };
export const clearToken = () => { localStorage.removeItem("token"); delete API.defaults.headers.common["Authorization"]; };

export default API;
