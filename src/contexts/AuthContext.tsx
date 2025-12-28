import React, { createContext, useContext, useState, ReactNode } from 'react';

interface User {
  username: string;
  token: string;
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<{ success: boolean; message?: string }>;
  signup: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);

  const login = async (username: string, password: string) => {
    try {
      const response = await fetch('/api/auth/login',  {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: "WEB",
          identifier: username, // Ekranda girilen değeri identifier olarak gönderiyoruz
          password: password,
          mfaCode: "000000"     // Sabit değer
        }),
      });

      const data = await response.json();

      if (response.ok && data.token) {
        setUser({ username, token: data.token });
        // Opsiyonel: Token'ı saklayabilirsiniz
        // localStorage.setItem('token', data.token);
        return { success: true };
      } else {
        return { success: false, message: data.message || "InvalidCredentials" };
      }
    } catch (error) {
      console.error("Login API Error:", error);
      return { success: false, message: "ServerConnectionError" };
    }
  };

  const signup = async (username: string, password: string): Promise<boolean> => {
    // Signup endpoint'ini paylaştığınızda burayı da benzer şekilde güncelleyebiliriz
    if (username.length >= 3 && password.length >= 4) {
      setUser({ username, token: 'mock-token' });
      return true;
    }
    return false;
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};