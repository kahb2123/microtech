import { createContext, useContext, useState, useEffect } from "react";
import API from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const initializeAuth = async () => {
      // Remove credentials left by older versions, which shared login state across tabs.
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      let cachedUser = null;
      const storedUser = sessionStorage.getItem("user");
      if (storedUser) {
        try {
          cachedUser = JSON.parse(storedUser);
          if (active) setUser(cachedUser);
        } catch {
          sessionStorage.removeItem("user");
          sessionStorage.removeItem("token");
        }
      }

      // Refresh permissions before protected routes make their initial decision.
      if (cachedUser && sessionStorage.getItem("token")) {
        try {
          const response = await API.get("/auth/me");
          const fullUser = response.data.data?.user || response.data.data;
          if (active) setUser(fullUser);
          sessionStorage.setItem("user", JSON.stringify(fullUser));
        } catch (error) {
          if (error.response?.status === 401) {
            if (active) setUser(null);
            sessionStorage.removeItem("user");
            sessionStorage.removeItem("token");
          }
          // Keep the cached user if the server is unreachable.
        }
      }
      if (active) setLoading(false);
    };

    initializeAuth();
    return () => {
      active = false;
    };
  }, []);

  const login = (userData, token) => {
    setUser(userData);
    sessionStorage.setItem("user", JSON.stringify(userData));
    sessionStorage.setItem("token", token);
    API.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("token");
    delete API.defaults.headers.common["Authorization"];
  };

  const updateUser = (updates) => {
    setUser((currentUser) => {
      if (!currentUser) return currentUser;
      const updatedUser = { ...currentUser, ...updates };
      sessionStorage.setItem("user", JSON.stringify(updatedUser));
      return updatedUser;
    });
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
    updateUser,
    isAuthenticated: !!user,
    hasPermission,
    hasRole,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
