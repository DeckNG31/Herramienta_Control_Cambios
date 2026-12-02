<<<<<<< HEAD
# 🖥️ Sistema de Control y Seguimiento de PCs

Aplicación profesional de gestión de equipos construida sobre **Google Apps Script + Google Sheets**.

---

## 📦 Archivos del Proyecto

| Archivo | Tipo | Descripción |
|---|---|---|
| `00_Config.gs` | Apps Script | Singleton de configuración global |
| `01_Models.gs` | Apps Script | Factory Pattern — objetos de dominio |
| `02_Repository.gs` | Apps Script | Repository Pattern — acceso a Sheets |
| `03_Services.gs` | Apps Script | Service Layer — lógica de negocio |
| `04_Controllers.gs` | Apps Script | Controllers — bridge UI ↔ Services |
| `05_UI.gs` | Apps Script | Menús, triggers, diálogos |
| `06_Utils.gs` | Apps Script | Utilidades compartidas |
| `index.html` | HTML | Sidebar principal |
| `dialog_form.html` | HTML | Formulario nuevo/editar registro |
| `dialog_pc.html` | HTML | Formulario registrar PC |
| `dialog_stats.html` | HTML | Estadísticas del sistema |

---

## 🚀 Instalación Paso a Paso

### 1. Crear el Google Spreadsheet

1. Ve a [Google Sheets](https://sheets.google.com) y crea una **nueva hoja de cálculo**.
2. Asígnale un nombre descriptivo, ej: `Control de PCs — IT`.

### 2. Abrir el Editor de Apps Script

1. En la hoja, ve al menú → **Extensiones → Apps Script**.
2. Se abrirá el editor de código. Verás un archivo `Código.gs` vacío.
3. **Elimina** ese archivo o vacía su contenido.

### 3. Crear los Archivos de Script

Para cada archivo `.gs`, haz lo siguiente:
1. Haz clic en **"+"** junto a "Archivos".
2. Selecciona **"Script"**.
3. Nombra el archivo exactamente igual (sin la extensión `.gs`): `00_Config`, `01_Models`, etc.
4. Pega el contenido completo del archivo correspondiente.

> **Orden recomendado:** `00_Config` → `01_Models` → `02_Repository` → `03_Services` → `04_Controllers` → `05_UI` → `06_Utils`

### 4. Crear los Archivos HTML

Para cada archivo `.html`:
1. Haz clic en **"+"** junto a "Archivos".
2. Selecciona **"HTML"**.
3. Nombra el archivo exactamente: `index`, `dialog_form`, `dialog_pc`, `dialog_stats`.
4. Pega el contenido completo.

### 5. Guardar y Ejecutar el Setup

1. Haz clic en el ícono 💾 **Guardar** (o Ctrl+S).
2. En el selector de funciones (dropdown), selecciona `ejecutarSetup`.
3. Haz clic en **▶ Ejecutar**.
4. **La primera vez**, Google pedirá permisos de autorización:
   - Haz clic en **"Revisar permisos"**.
   - Selecciona tu cuenta de Google.
   - Haz clic en **"Permitir"**.
5. Vuelve a tu Google Sheet. Se habrán creado las hojas automáticamente.

### 6. Usar la Aplicación

1. **Recarga** la hoja de cálculo (F5 o Ctrl+R).
2. Aparecerá el menú **🖥️ Control de PCs** en la barra superior.
3. Ve a **🖥️ Control de PCs → 📋 Abrir Panel de Control**.
4. ¡El sidebar se abrirá a la derecha!

---

## 📋 Estructura de Hojas Creadas

| Hoja | Descripción |
|---|---|
| **Historial** | Todos los registros de cambios/eventos |
| **PCs** | Catálogo de equipos (pre-cargado con 5 PCs de ejemplo) |
| **Tipos_Cambio** | Categorías y subcategorías de eventos |
| **Usuarios** | Lista de técnicos responsables |
| **Config** | Parámetros globales del sistema |
| **_Cache** | Hoja oculta para uso interno |

---

## 🎯 Funcionalidades

### Panel de Control (Sidebar)
- **Stats Bar**: total, este mes, pendientes, alta prioridad
- **Búsqueda libre**: filtra en descripción, PC y notas
- **Filtros combinables**: PC, tipo, estado, prioridad, rango de fechas
- **Lista de registros** con badges visuales de estado/prioridad
- **Paginación** automática (30 registros por página)
- **Acciones** en cada registro: editar y eliminar (soft delete)
- **Exportar** los resultados filtrados a una nueva hoja

### Nuevo Registro (Diálogo)
- Selector de PC con preview de usuario y área
- Subtipos dinámicos según el tipo de cambio seleccionado
- Selector visual de prioridad (Alta/Media/Baja)
- Validación en cliente y feedback inmediato

### Gestión de PCs
- Registrar equipos con todos sus datos técnicos
- El historial se vincula automáticamente al PC

### Estadísticas
- 6 KPIs principales
- Gráficas de barras por tipo de cambio y estado

---

## 🏗️ Arquitectura y Patrones de Diseño

```
┌─────────────────────────────────────────────┐
│           UI (HTML + JavaScript)             │
│  index.html · dialog_form.html · dialog_pc  │
└──────────────────┬──────────────────────────┘
                   │ google.script.run
┌──────────────────▼──────────────────────────┐
│            Controllers (04)                  │
│  ctrl_registrarCambio · ctrl_listarHistorial │
│  ctrl_getEstadisticas · ctrl_exportarReporte │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│            Services (03)                     │
│  HistorialService · PCService · SetupService │
└──────┬───────────────────────────┬──────────┘
       │                           │
┌──────▼──────┐             ┌──────▼──────────┐
│ Repository  │             │   Factory/Models │
│    (02)     │             │      (01)        │
│ Historial   │             │ RecordFactory    │
│ PC          │             │ createRecord()   │
│ Catálogo    │             │ fromRow() / toRow│
└──────┬──────┘             └─────────────────┘
       │
┌──────▼──────────────────────────────────────┐
│           Google Sheets                      │
│  Historial · PCs · Tipos_Cambio · Usuarios  │
└─────────────────────────────────────────────┘
```

| Patrón | Implementación |
|---|---|
| **Singleton** | `Config` — única instancia de configuración global |
| **Repository** | `HistorialRepository`, `PCRepository` — I/O aislada |
| **Service Layer** | `HistorialService`, `PCService` — lógica de negocio |
| **Factory Method** | `RecordFactory` — construcción/validación de objetos |

---

## 🔧 Personalización

### Agregar un nuevo campo al Historial
1. `00_Config.gs` → agrega el índice en `cols.historial` y el header en `headers.historial`
2. `01_Models.gs` → agrega el campo en `createHistorialRecord()`, `fromHistorialRow()` y `toHistorialRow()`
3. `dialog_form.html` → agrega el campo HTML y su value en `formData`

### Agregar un nuevo tipo de cambio
- Edita `Tipos_Cambio` directamente en la hoja de cálculo, ¡no necesitas tocar el código!

### Cambiar el nombre de una hoja
- Solo modifica `00_Config.gs` → `sheets.NOMBRE_HOJA`. El resto del sistema se adapta automáticamente.

---

## 📋 Licencia

Uso interno — IT Department.
=======
# Herramienta_Control_Cambios
Herramienta creada Con AppScript para gestionar cambios de pc , actualizaciones y todo lo vinculado a las actividades diarias de soporte tecnico
>>>>>>> 381b8f61aa2c20f5e94362b61dbbab6ef13373d6
