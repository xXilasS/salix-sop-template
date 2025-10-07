import { post } from './api';
import type { User } from '../types/sop.types';

interface LoginResponse {
  success: boolean;
  token: string;
  user: User;
}

interface RegisterResponse {
  success: boolean;
  user: User;
}

export const login = async (email: string, password: string): Promise<LoginResponse> => {
  console.log('🔐 Using regular auth/login endpoint (mobile not deployed yet)');
  console.log('🔍 About to call post() function from api.ts');
  console.log('🔍 URL will be: /auth/login');
  console.log('🔍 Data will be:', { email, password: '***' });

  try {
    // Use regular auth endpoint since mobile endpoint isn't deployed on Railway yet
    const response = await post<LoginResponse>('/auth/login', { email, password });

    console.log('✅ Login successful:', response);

    // Store token and user in localStorage
    if (response.token) {
      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
    }

    return response;
  } catch (error) {
    console.error('❌ Login failed in auth.service.ts:', error);
    throw error;
  }
};

export const register = async (name: string, email: string, password: string): Promise<RegisterResponse> => {
  return await post<RegisterResponse>('/auth/register', { name, email, password });
};

export const logout = async (): Promise<void> => {
  try {
    const token = localStorage.getItem('token');

    if (token) {
      // Notify server of logout
      const apiUrl = import.meta.env.PROD ? 'https://albion-prod-production.up.railway.app/api' : '/api';

      try {
        await fetch(`${apiUrl}/auth/logout`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
        });
        console.log('✅ Server notified of logout');
      } catch (error) {
        console.warn('⚠️ Logout notification failed:', error);
      }
    }

    // Clear all authentication data from localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');

    console.log('✅ Logout completed - all tokens cleared');
  } catch (error) {
    console.error('❌ Logout error:', error);
    // Even if logout fails, clear local storage
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  }
};

export const logout = (): void => {
  // Remove token and user from localStorage
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

export const getCurrentUser = (): User | null => {
  const userStr = localStorage.getItem('user');
  if (userStr) {
    return JSON.parse(userStr);
  }
  return null;
};

export const isAuthenticated = (): boolean => {
  return !!localStorage.getItem('token');
};

export const hasRole = (role: string | string[]): boolean => {
  const user = getCurrentUser();
  if (!user) return false;

  if (Array.isArray(role)) {
    return role.includes(user.role);
  }

  return user.role === role;
};

// Export auth object for backward compatibility
export const auth = {
  login,
  register,
  logout,
  getCurrentUser,
  isAuthenticated,
  hasRole
};
