import { createContext, useContext, useState } from "react";

const TOKEN_STORAGE_KEY = "mama_esis_admin_tokens_v1";
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

const AuthContext = createContext(null);

function loadTokens() {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [tokens, setTokens] = useState(loadTokens);

  const saveTokens = (nextTokens) => {
    setTokens(nextTokens);
    try {
      if (nextTokens) {
        localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(nextTokens));
      } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const login = async (username, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(data?.detail || "Invalid username or password.");
    }
    saveTokens({ access: data.access, refresh: data.refresh });
  };

  const logout = () => saveTokens(null);

  return (
    <AuthContext.Provider
      value={{
        tokens,
        isAuthenticated: Boolean(tokens?.access),
        login,
        logout,
        saveTokens,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
