# Walkthrough: Módulo Wiki

He implementado de forma completa la funcionalidad de la Wiki o Base de Conocimiento solicitada.

## Resumen de Cambios Realizados

1. **Base de Datos:**
   - He ejecutado un comando de inicialización de MySQL para crear automáticamente la tabla `wiki_entries`. Esta tabla almacena los artículos e incluye los metadatos necesarios como ID, categoría, contenido, enlaces y fechas de actualización.

2. **Backend (Node.js/Express):**
   - En el archivo `app.js`, agregué el conjunto completo de APIs REST (CRUD) bajo la ruta `/api/wiki` que se conectan con MySQL:
     - `GET /api/wiki` (Listar artículos)
     - `GET /api/wiki/:id` (Ver un artículo)
     - `POST /api/wiki` (Crear nuevo)
     - `PUT /api/wiki/:id` (Modificar)
     - `DELETE /api/wiki/:id` (Borrado lógico)
   - El servidor Express fue reiniciado exitosamente para activar las nuevas rutas.

3. **Frontend (HTML y CSS):**
   - En `index.html`, agregué el botón de navegación principal "Wiki / Base de Conocimiento" dentro del menú lateral.
   - Creé la vista principal `view-wiki` que contiene una barra de búsqueda inteligente y filtros por categoría (Fallas, Incidencias, Documentación, Links, Otro).
   - Añadí un "Drawer" (panel desplegable lateral) donde se ubica el formulario para editar o crear los artículos.

4. **Lógica JS (`webapp_scripts.js`):**
   - Adapté el objeto "mock" de `google.script.run` para simular las llamadas hacia nuestro propio backend (Fetch API) de manera que se integre nativamente en la misma estructura del sistema.
   - Agregué el renderizado de la Wiki, de tal forma que los saltos de línea se visualicen correctamente, se destaquen las categorías mediante "badges" de colores y se puedan gestionar visualmente los enlaces.
   - Implementé alertas ("toasts") y "Swal" (SweetAlert) para la confirmación al borrar los artículos.

## Verificación

Como la base de datos local y el servidor local ya han sido reiniciados y la tabla creada, puedes empezar a probarlo:

1. Ve a tu navegador y recarga la pestaña `http://localhost:3000`.
2. Haz clic en "Wiki / Base de Conocimiento" en el panel izquierdo.
3. Prueba crear el primer artículo (ej. Documentación de red), intenta filtrar, y finalmente editarlo.
