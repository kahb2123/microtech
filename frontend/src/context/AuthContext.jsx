import { createContext, useContext, useState, useEffect } from "react";
import API from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u = localStorage.getItem("user");
    if (u) {
      const parsed = JSON.parse(u);
      setUser(parsed);
      if (!parsed.permissions || parsed.permissions.length === 0) {
        API.get("/auth/me")
          .then((r) => {
            const fullUser = r.data.data?.user || r.data.data;
            setUser(fullUser);
            localStorage.setItem("user", JSON.stringify(fullUser));
          })
          .catch(() => {
            localStorage.removeItem("user");
            localStorage.removeItem("token");
            setUser(null);
          });
      }
    }
    setLoading(false);
  }, []);

  const login = (userData, token) => {
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
    localStorage.setItem("token", token);
    API.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    delete API.defaults.headers.common["Authorization"];
  };

  const hasPermission = (permission) => {
    if (!user) return false;
    return user.permissions && user.permissions.includes(permission);
  };

  const hasRole = (role) => {
    if (!user) return false;
    return user.role_name === role || user.role_id === role;
  };

  const value = {
    user,
    loading,
    login,
    logout,
    isAuthenticated: !!user,
    hasPermission,
    hasRole,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
