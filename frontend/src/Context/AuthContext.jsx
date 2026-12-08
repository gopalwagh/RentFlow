import { createContext, useContext, useState, useEffect, useRef } from "react";
import api, { setAccessToken } from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const saveSession = (token) => {
    setAccessToken(token);
    setUser({ authenticated: true});
  };

  const restoreStarted = useRef(false);

  useEffect(() => {
    if (restoreStarted.current) return;

    restoreStarted.current = true;
    const restoreSession = async () => {
      try {
        const response = await api.post("/auth/refresh");
        saveSession(response.data.data.access_token);
      } catch {
        setAccessToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const loginWithGoogle = async (idToken) => {
    const response = await api.post("/auth/google", {
      id_token: idToken,
    });

    saveSession(response.data.data.access_token);
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
