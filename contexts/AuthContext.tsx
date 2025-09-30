import React, { createContext, useState, useEffect, useCallback } from 'react';
import type { User, Merchant, ZoneAdmin } from '../types';
import { supabase } from '../services/supabaseService';

interface AuthContextType {
  user: User | null;
  admin: ZoneAdmin | null;
  merchant: Merchant | null;
  isLoading: boolean;
  login: (phone: string) => Promise<User | null>;
  logout: () => void;
  updateUser: (user: User) => void;
  adminLogin: (password: string) => Promise<ZoneAdmin | null>;
  adminLogout: () => void;
  merchantLogin: (username: string, password: string) => Promise<Merchant | null>;
  merchantLogout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [admin, setAdmin] = useState<ZoneAdmin | null>(null);
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const [sessionUser, sessionAdmin, sessionMerchant] = await Promise.all([
        supabase.getSessionUser(),
        supabase.getAdminSession(),
        supabase.getSessionMerchant(),
      ]);

      if (sessionUser) setUser(sessionUser);
      if (sessionAdmin) setAdmin(sessionAdmin);
      if (sessionMerchant) setMerchant(sessionMerchant);

    } catch (error) {
      console.error("Session check failed:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = async (phone: string): Promise<User | null> => {
    const loggedInUser = await supabase.loginUser(phone);
    if (loggedInUser) {
      setUser(loggedInUser);
    }
    return loggedInUser;
  };

  const logout = async () => {
    await supabase.logoutUser();
    setUser(null);
  };

  const adminLogin = async (password: string): Promise<ZoneAdmin | null> => {
    const loggedInAdmin = await supabase.loginAdmin(password);
    if (loggedInAdmin) {
      setAdmin(loggedInAdmin);
    }
    return loggedInAdmin;
  };
  
  const adminLogout = async () => {
    await supabase.logoutAdmin();
    setAdmin(null);
  };

  const merchantLogin = async (username: string, password: string): Promise<Merchant | null> => {
    const loggedInMerchant = await supabase.loginMerchant(username, password);
    if (loggedInMerchant) {
      setMerchant(loggedInMerchant);
    }
    return loggedInMerchant;
  };

  const merchantLogout = async () => {
    await supabase.logoutMerchant();
    setMerchant(null);
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider value={{ user, admin, merchant, isLoading, login, logout, updateUser, adminLogin, adminLogout, merchantLogin, merchantLogout }}>
      {children}
    </AuthContext.Provider>
  );
};