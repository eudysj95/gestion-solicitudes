/**
 * PUNTO DE ENTRADA DEL FRONTEND. Orden de providers (importa):
 *   BrowserRouter → define las rutas
 *     AuthProvider → el contexto de sesión debe envolver a App porque
 *                    App y sus páginas lo consumen con useAuth()
 *       App        → header + rutas
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import { AuthProvider } from "./auth.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
