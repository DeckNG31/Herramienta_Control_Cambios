# Agregar Sección Wiki

La idea de añadir una sección "Wiki" o Base de Conocimientos es excelente. Permitirá centralizar las soluciones a problemas comunes, documentar incidencias, y guardar links útiles para el equipo de soporte IT, evitando que el conocimiento se pierda o quede disperso.

## User Review Required

> [!IMPORTANT]
> Esta implementación requiere crear una nueva tabla en la base de datos MySQL para almacenar los artículos de la wiki. El plan incluye un script/consulta SQL que deberás ejecutar en tu motor de base de datos.

## Proposed Changes

### 1. Base de Datos (MySQL)

Se necesita ejecutar el siguiente script en la base de datos `gestion_pcs_db` para crear la tabla que almacenará los artículos de la wiki.

```sql
CREATE TABLE IF NOT EXISTS wiki_entries (
  id VARCHAR(100) PRIMARY KEY,
  titulo VARCHAR(255) NOT NULL,
  categoria VARCHAR(100) NOT NULL,
  contenido TEXT NOT NULL,
  enlaces TEXT,
  fecha_creacion DATETIME NOT NULL,
  fecha_actualizacion DATETIME NOT NULL,
  activo TINYINT(1) DEFAULT 1
);
```

### 2. Backend (Node.js/Express)

#### [MODIFY] [app.js](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/src/app.js)
Se añadirán las siguientes rutas RESTful para gestionar la wiki:
- `GET /api/wiki`: Obtener todos los artículos activos.
- `GET /api/wiki/:id`: Obtener un artículo específico.
- `POST /api/wiki`: Crear un nuevo artículo.
- `PUT /api/wiki/:id`: Editar un artículo existente.
- `DELETE /api/wiki/:id`: Eliminar (borrado lógico) un artículo.

### 3. Frontend

#### [MODIFY] [index.html](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/public/index.html)
- Añadir un nuevo botón en el Sidebar (navegación) para "Wiki".
- Añadir una nueva vista `<div id="view-wiki" class="view">`.
- Crear la interfaz que incluya:
  - Buscador y filtro por categoría (Fallas, Documentación, Links, etc).
  - Listado en formato de tarjetas (cards) o tabla para acceder rápidamente a los artículos.
  - Botón para "Nuevo Artículo".
  - Drawer (panel lateral) para el formulario de creación/edición de artículos de la wiki (Título, Categoría, Contenido, Enlaces útiles).

#### [MODIFY] [webapp_scripts.js](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/public/webapp_scripts.js)
- Añadir la conexión a los endpoints del backend (`ctrl_getWiki`, `ctrl_crearWiki`, etc.) dentro de la configuración simulada `google.script.run`.
- Agregar lógica de renderizado, búsqueda, paginación (si aplica) y manejo del panel lateral para guardar/editar y visualizar el contenido de los artículos de la wiki.

## Verification Plan

### Manual Verification
1. Ingresar a la base de datos local y ejecutar la sentencia de creación de tabla.
2. Refrescar la web y verificar que la pestaña "Wiki" aparece en el menú lateral.
3. Crear un nuevo artículo, editarlos, usar el buscador y borrarlos.
4. Validar que la información perdure correctamente tras refrescar.
