import { useState, createContext, useContext, useEffect } from "react";
import Cookies from "js-cookie";
import { fetchUserProfile } from "../Services/user-services";
import { api } from "../Services/api";
import { UserProfile } from "../types/profile.types";
type AuthContextType = {
  isAuthenticated: boolean;
  token: string | null;
  login: (token: string, rememberMe?: boolean) => void;
  logout: () => void;
  profile?: UserProfile | null;
  loading?: boolean;
  refreshProfile?: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setToken] = useState<string | null>(
    () => Cookies.get("token") || null
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(!!token);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setIsAuthenticated(!!token);
  }, [token]);

  useEffect(() => {
    if (token) {
      setLoading(true);
      fetchUserProfile(token)
        .then((userData) => {
          setProfile(userData);
        })
        .catch((err) => console.error(err))
        .finally(() => setLoading(false));
    } else {
      setProfile(null);
      setLoading(false);
    }
  }, [token]);

  const refreshProfile = async () => {
    if (!token) return;
    try {
      const userData = await fetchUserProfile(token);
      setProfile(userData);
    } catch (err) {
      console.error(err);
    }
  };

  const login = (newToken: string, rememberMe?: boolean) => {
    if (rememberMe) {
      Cookies.set("token", newToken, { expires: 30 });
    } else {
      Cookies.set("token", newToken);
    }
    setToken(newToken);
    setIsAuthenticated(true);
  };

  const logout = async () => {
    try {
      await api.post("/api/logout", {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (err) {
      console.log("Logout error (ignored):", err);
    }

    Cookies.remove("token");
    setToken(null);
    setIsAuthenticated(false);
    window.location.reload();
  };


  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        token,
        login,
        logout,
        profile,
        loading,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
