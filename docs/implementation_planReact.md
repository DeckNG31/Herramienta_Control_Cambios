# Migración y Mejora del Frontend (React + Vite)

Este plan detalla los pasos para migrar el frontend actual (basado en archivos estáticos `index.html`, `webapp_scripts.js` y `webapp_styles.css`) a un framework moderno, con el objetivo de hacerlo más mantenible, escalable y visualmente atractivo.

## User Review Required

> [!WARNING]  
> **Framework:** Propongo utilizar **React con Vite** por ser el estándar más popular, rápido y con mayor ecosistema para herramientas de gráficos (como Recharts). ¿Estás de acuerdo con usar React, o prefieres otro framework como Vue o Svelte?

> [!IMPORTANT]  
> **Estilos (CSS):** Propongo reutilizar tus estilos actuales (`webapp_styles.css`) pero dividiéndolos en Módulos CSS (`.module.css`) por componente, para no perder tu diseño actual que ya se ve muy bien. Opcionalmente, podríamos migrar a **Tailwind CSS**, pero requeriría reescribir las clases. ¿Mantenemos CSS modularizado o pasamos a Tailwind?

## Open Questions

1. **Directorio:** Crearé una carpeta llamada `frontend` (o `client`) en la raíz del proyecto para alojar la aplicación React. El backend Express en `src/app.js` se modificará para servir los archivos de producción de React una vez compilados. ¿Te parece bien esta estructura?
2. **Gráficos:** ¿Hay algún gráfico en particular (además del de estado y tipo de cambio) que te gustaría ver en el Dashboard principal?

## Proposed Changes

La migración se realizará de forma iterativa para no romper la aplicación actual. La carpeta `public/` actual se mantendrá intacta hasta que el nuevo frontend esté 100% funcional.

### 1. Inicialización del Nuevo Proyecto Frontend

#### [NEW] `frontend/` (Directorio raíz del cliente)
- Inicializar un proyecto con **Vite + React** (`npm create vite@latest frontend -- --template react`).
- Instalar dependencias clave: `react-router-dom` (navegación), `recharts` o `chart.js` (gráficos), `lucide-react` (iconos).

### 2. Capa de Servicios y Estado (Data Fetching)

El frontend actual usa un adaptador `google.script.run` heredado.
#### [NEW] `frontend/src/services/api.js`
- Crear un cliente `fetch` o `axios` limpio para interactuar directamente con los endpoints de tu API Express (`/api/pcs`, `/api/historial`, etc.).
#### [NEW] `frontend/src/context/ThemeContext.jsx`
- Proveedor de estado global para manejar el estado del **Modo Oscuro** (Dark Mode), guardando la preferencia en `localStorage`.

### 3. Componentización de la Interfaz

Se dividirán los casi 1500 líneas de `webapp_scripts.js` en componentes React reutilizables:

#### [NEW] Componentes de Layout
- `frontend/src/components/layout/Sidebar.jsx`
- `frontend/src/components/layout/Topbar.jsx`
- `frontend/src/components/layout/AppLayout.jsx`

#### [NEW] Vistas (Pages)
- `frontend/src/pages/Dashboard/Dashboard.jsx`: Incluirá los nuevos componentes de gráficos de Recharts.
- `frontend/src/pages/Equipos/Equipos.jsx`: Tabla de equipos con filtrado reactivo.
- `frontend/src/pages/Historial/Historial.jsx`: Tabla paginada del historial.
- `frontend/src/pages/GLPI/GlpiView.jsx`: Vista de sincronización de impresoras y tóners.

#### [NEW] Componentes UI Reutilizables
- Formularios y cajones (Drawers) deslizables para registrar y editar PCs (`Drawer.jsx`, `PcForm.jsx`).

### 4. Soporte para Dark Mode

#### [MODIFY] `frontend/src/index.css`
- Adaptar tus variables CSS actuales (`--bg`, `--t1`, `--border`, etc.) para que reaccionen a un atributo `data-theme="dark"` en el elemento raíz HTML.
- Se agregarán los colores invertidos para fondos oscuros y textos claros.

### 5. Integración con el Backend

#### [MODIFY] `src/app.js` (Backend Express)
- Configurar Express para servir los archivos estáticos de la carpeta `frontend/dist` en lugar de la carpeta `public/` antigua (solo para producción).

## Verification Plan

### Manual Verification
1. **Levantar el entorno de desarrollo:** Ejecutar `npm run dev` en la carpeta `frontend`.
2. **Navegación:** Comprobar que el enrutamiento (React Router) funciona sin recargar la página.
3. **Data Fetching:** Verificar que las listas de PCs, Historial y GLPI cargan los datos correctos desde el backend local.
4. **Modo Oscuro:** Alternar el interruptor de modo oscuro y comprobar que todas las vistas y componentes se adaptan correctamente.
5. **Gráficos:** Comprobar que los gráficos del Dashboard (Recharts) se renderizan y responden al hover y a los clics (drill-down).
6. **Build:** Ejecutar `npm run build` y comprobar que Express sirve la aplicación compilada correctamente.
