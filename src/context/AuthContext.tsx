import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

interface User {
  id: number;
  username: string;
  role: string;
  full_name: string;
  branch_id?: number;
  email?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User, rememberMe?: boolean) => void;
  logout: (reason?: 'user_initiated' | 'session_expired' | 'unauthorized') => Promise<void>;
  refreshToken: () => Promise<boolean>;
  isAuthenticated: boolean;
  isLoading: boolean;
  updateProfile: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

axios.defaults.withCredentials = true;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth state from storage
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const meResponse = await axios.get('/api/auth/me');
        const { token: freshToken, user: freshUser } = meResponse.data;
        setToken(freshToken);
        setUser(freshUser);
      } catch (meError: any) {
        try {
          const refreshResponse = await axios.post('/api/auth/refresh');
          const { token: freshToken, user: freshUser } = refreshResponse.data;
          setToken(freshToken);
          setUser(freshUser);
        } catch (refreshError) {
          console.error('Auth initialization failed:', meError || refreshError);
          setToken(null);
          setUser(null);
        }
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = useCallback((newToken: string, newUser: User, rememberMe: boolean = true) => {
    try {
      setToken(newToken);
      setUser(newUser);
      
      console.log('Login successful:', newUser.username);
    } catch (e) {
      console.error('Login storage failed:', e);
      throw e;
    }
  }, []);

  const logout = useCallback(async (reason: 'user_initiated' | 'session_expired' | 'unauthorized' = 'user_initiated') => {
    try {
      if (token) {
        await axios.post('/api/auth/logout', { reason }, {
          validateStatus: () => true
        }).catch(() => {});
      }
    } finally {
      setToken(null);
      setUser(null);
      
      console.log('Logout successful:', reason);
    }
  }, [token]);

  const refreshToken = useCallback(async (): Promise<boolean> => {
    try {
      const response = await axios.post('/api/auth/refresh');
      const { token: newToken, user: newUser } = response.data;
      
      setToken(newToken);
      setUser(newUser);
      
      console.log('Token refreshed successfully');
      return true;
    } catch (e) {
      console.error('Token refresh failed:', e);
      await logout('session_expired');
      return false;
    }
  }, [logout]);

  const updateProfile = useCallback((userData: Partial<User>) => {
    setUser(prev => {
      if (!prev) return null;
      const updated = { ...prev, ...userData };
      return updated;
    });
  }, []);

  const value: AuthContextType = {
    user,
    token,
    login,
    logout,
    refreshToken,
    isAuthenticated: !!token,
    isLoading,
    updateProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  if (context.isLoading) {
    // Return a loading state instead of throwing
    return { ...context, isAuthenticated: false };
  }
  return context;
};

export default AuthContext;
