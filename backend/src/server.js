/**
 * PUNTO DE ENTRADA DEL PROCESO (único lugar que hace listen).
 * Toda la app vive en createApp() (app.js) para que los tests no necesiten
 * un puerto real.
 */
import { createApp } from "./app.js";
import { config } from "./config.js";

const app = createApp();

app.listen(config.port, () => {
  console.log(`API escuchando en http://localhost:${config.port}`);
});
