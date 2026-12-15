import { createContext, useContext, useState } from 'react';
import { loginReq, registerReq } from '../api/endpoints';

const AuthContext = createContext(null);

//reads the payload of a JWT (used as a fallback if the login response has no user object)
const decodeJwt = (token) => {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
};

const loadUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);

  const saveSession = (data, fallbackName) => {
    const token = data.token;
    if (!token) throw new Error('Login response has no token (check AuthContext.jsx)');
    const u = data.user || {};
    const payload = decodeJwt(token) || {};
    const session = {
      id: u._id || u.id || payload.id || payload.userId || payload._id,
      username: u.username || u.name || payload.username || fallbackName,
    };
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(session));
    setUser(session);
  };

 const login = async (identifier, password) => {
    const res = await loginReq(identifier, password);
    saveSession(res.data, identifier);
};

  const register = async (username, email, password) => {
    const res = await registerReq(username, email, password);
    //if register already returns a token, use it, otherwise log in right after
    if (res.data?.token) saveSession(res.data, username);
    else await login(email, password);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };
  
  const updateUser = (updatedUser) => {
    const updatedSession = {
        ...user,
        id: updatedUser._id || updatedUser.id || user.id,
        username: updatedUser.username || user.username
    };

    localStorage.setItem('user', JSON.stringify(updatedSession));
    setUser(updatedSession);
 };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUser }}> {children}</AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
