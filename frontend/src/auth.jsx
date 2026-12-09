/**
 * CONTEXTO DE SESIÓN (React Context)
 *
 * Al montar, llama GET /auth/me: si la cookie httpOnly sigue válida el
 * backend devuelve el usuario y la sesión "revive" sin pedir credenciales
 * de nuevo (recargar la pestaña no desloguea). Si no hay cookie o expiró,
 * user queda en null y RutaAdmin redirige a /login.
 */
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const data = await api.post("/auth/login", { email, password });
    setUser(data.user);
  };

  const logout = async () => {
    await api.post("/auth/logout");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
