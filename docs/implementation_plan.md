# 🚀 Plan de Mejora, Escalabilidad y Rendimiento — Control de PCs

Análisis completo del sistema actual y plan de mejoras para optimizar tiempos de carga, experiencia de usuario y preparar la aplicación para escalar.

---

## Estado Actual del Sistema

| Aspecto | Estado | Nota |
|---------|--------|------|
| Arquitectura | ✅ Sólida | MVC + Repository + Factory + Singleton |
| Código backend | ✅ Bien organizado | 7 archivos `.gs` con responsabilidades claras |
| UI/UX | ⚠️ Funcional, con margen de mejora | Sidebar + WebApp + Diálogos |
| Performance | ⚠️ Cuellos de botella evidentes | Lecturas completas de hoja en cada operación |
| Escalabilidad | ❌ Limitada | Sin caché, sin batch reads, todo en memoria |

---

## 🔴 Problema 1: Carga Inicial Lenta (3 llamadas paralelas sin caché)

### Diagnóstico

Al abrir el sidebar ([index.html:659-663](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/index.html#L659-L663)), se disparan **3 llamadas `google.script.run` simultáneas**:

```javascript
window.addEventListener('load', () => {
  loadOptions();   // → ctrl_getFilterOptions → lee PCs + Historial completo
  loadStats();     // → ctrl_getEstadisticas  → lee Historial completo otra vez
  loadRecords();   // → ctrl_listarHistorial  → lee Historial completo OTRA VEZ
});
```

Cada una de esas llamadas ejecuta `base.getAllRaw()` en [02_Repository.gs:46-49](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/02_Repository.gs#L46-L49), que hace `sheet.getRange().getValues()` — **la operación más costosa de Apps Script**. El historial se lee 3 veces.

### Solución Propuesta: Controller Unificado + Caché de Script

#### A) Crear un `ctrl_initSidebar()` que consolide las 3 llamadas en una sola:

```javascript
// 04_Controllers.gs — NUEVO
function ctrl_initSidebar(page, pageSize) {
  return _safe(() => {
    const options  = HistorialService.getFilterOptions();
    const stats    = HistorialService.getEstadisticas();
    const list     = HistorialService.listar({}, page || 1, pageSize);
    return _ok({ options, stats, list });
  });
}
```

> [!IMPORTANT]
> Esto reduce de **3 round-trips servidor** a **1 solo**, pero todavía lee la hoja 3 veces internamente. La siguiente mejora resuelve eso.

#### B) Implementar CacheService con `_Cache` sheet o PropertiesService

En [02_Repository.gs](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/02_Repository.gs), añadir un wrapper de caché a nivel de ejecución del script:

```javascript
// Caché en memoria por ejecución (dura ~30s en Apps Script)
const _executionCache = {};

function _getAllDataCached(sheetName) {
  if (_executionCache[sheetName]) return _executionCache[sheetName];
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const data = sheet.getLastRow() < 2 ? [] 
    : sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  _executionCache[sheetName] = data;
  return data;
}
```

Para un caché más persistente (útil con muchos registros):

```javascript
// Usar CacheService de Apps Script (hasta 6h, 100KB por clave)
function _getCachedHistorial() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get('historial_data');
  if (cached) return JSON.parse(cached);
  
  const data = _readFromSheet();
  cache.put('historial_data', JSON.stringify(data), 300); // 5 min
  return data;
}
```

> [!WARNING]
> `CacheService` tiene un límite de 100KB por clave. Para historiales grandes (>500 registros), se necesita particionar o usar `PropertiesService`.

---

## 🔴 Problema 2: Cada Operación Lee TODA la Hoja

### Diagnóstico

En [02_Repository.gs](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/02_Repository.gs):
- `getAll()` → lee todas las filas
- `getById()` → lee **todas** las filas y filtra en memoria (L110-112)
- `query()` → lee **todas** las filas y filtra en memoria (L129-170)
- `_findRowById()` → lee **todas** las filas y busca en loop (L80-87)
- `getUniqueValues()` → lee todas las filas

Con 100 registros son ~200ms. Con 1,000+ registros, esto sube a **2-5 segundos por llamada**.

### Soluciones Propuestas

#### A) Lecturas Selectivas con Índices

Crear un índice en la hoja `_Cache` que mapee `ID → rowNumber`:

```javascript
// Lectura de un solo registro sin leer toda la hoja
function getByIdFast(id) {
  const rowNum = _getRowFromIndex(id);
  if (rowNum < 0) return null;
  const sheet = _getSheet();
  return sheet.getRange(rowNum, 1, 1, sheet.getLastColumn()).getValues()[0];
}
```

#### B) Paginación en el Servidor (ya parcialmente implementada)

El [HistorialService.listar()](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/03_Services.gs#L114-L134) hace paginación, pero **después** de leer todos los datos. La mejora sería limitar la lectura a un rango:

```javascript
// En vez de leer 1000 filas y tomar 30, leer solo el rango necesario
function getPage(page, pageSize) {
  const sheet = _getSheet();
  const lastRow = sheet.getLastRow();
  const startRow = Math.max(2, lastRow - (page * pageSize) + 1);
  const numRows = Math.min(pageSize, lastRow - 1);
  return sheet.getRange(startRow, 1, numRows, sheet.getLastColumn()).getValues();
}
```

> [!CAUTION]
> La paginación directa por rango de filas solo funciona si los datos ya están ordenados en la hoja. Si hay filtros activos, hay que leer todo y filtrar.

---

## 🟡 Problema 3: Soft Delete sin Limpieza

### Diagnóstico

El [softDelete](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/02_Repository.gs#L207-L218) marca `Activo = FALSE` pero las filas permanecen para siempre en la hoja. Cada operación sigue leyendo esas filas.

### Solución

1. **Crear un trigger temporal** que ejecute una limpieza nocturna:
```javascript
function limpiarRegistrosInactivos() {
  const diasRetencion = 90;
  const sheet = HistorialRepository._getSheet();
  // Eliminar filas con Activo=FALSE y Modificado_En > 90 días
}
```

2. **Mover a hoja de archivo**: En vez de borrar, mover los registros inactivos a una hoja `_Archivo`.

---

## 🟡 Problema 4: Carga Secuencial del Frontend

### Diagnóstico

En [index.html](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/index.html), la UI muestra un spinner genérico y espera a que las 3 llamadas terminen. No hay **skeleton loading** ni **progressive rendering**.

### Soluciones

#### A) Skeleton Loading
Reemplazar el spinner inicial por skeletons animados que muestren la estructura de la UI mientras carga:

```html
<div class="skeleton-stats">
  <div class="skeleton-box"></div>
  <div class="skeleton-box"></div>
  <div class="skeleton-box"></div>
  <div class="skeleton-box"></div>
</div>
```

```css
.skeleton-box {
  background: linear-gradient(90deg, var(--bg-card) 25%, var(--bg-hover) 50%, var(--bg-card) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: var(--radius-sm);
  height: 48px;
}
@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
```

#### B) Virtualización de Lista (para webapp.html)
El [webapp.html](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/webapp.html) (73KB) renderiza **todas** las filas en el DOM. Con 500+ registros, el DOM se vuelve pesado.

Implementar un scroll virtual que solo renderice las filas visibles:

```javascript
function renderVirtualList(records, containerEl, rowHeight = 48) {
  const visibleCount = Math.ceil(containerEl.clientHeight / rowHeight) + 5;
  // Solo renderizar las filas que están en el viewport
}
```

---

## 🟡 Problema 5: webapp.html es un Monolito de 73KB

### Diagnóstico

[webapp.html](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/webapp.html) tiene **2073 líneas** con todo inline: CSS, HTML y JavaScript. Esto impacta:
- Tiempo de carga inicial (el navegador debe parsear todo)
- Mantenibilidad (difícil de modificar)
- No se puede cachear CSS/JS por separado

### Solución

Separar en archivos parciales usando `<?!= include('file') ?>`:

```
webapp.html          → shell + layout
webapp_styles.html   → CSS
webapp_scripts.html  → JavaScript
webapp_templates.html → Templates HTML de cada vista
```

```html
<!-- webapp.html -->
<!DOCTYPE html>
<html lang="es">
<head>
  <?!= include('webapp_styles') ?>
</head>
<body>
  <!-- HTML shell -->
  <?!= include('webapp_scripts') ?>
</body>
</html>
```

---

## 🟢 Mejoras de Experiencia de Usuario (UX)

### 1. Feedback Visual Inmediato

| Acción | Actual | Mejorado |
|--------|--------|----------|
| Crear registro | Overlay bloqueante | Toast con animación + actualización optimista |
| Eliminar | `confirm()` nativo | Modal custom con undo (5s) |
| Filtrar | Recarga completa | Transición fade sobre la tabla |
| Cambiar página | Flash de contenido | Slide transition entre páginas |

### 2. Actualización Optimista

Al guardar un registro, añadirlo al DOM inmediatamente y revertir si el server falla:

```javascript
function guardarRegistro(formData) {
  // 1. Añadir al DOM inmediatamente (optimistic)
  const tempId = 'temp-' + Date.now();
  addRecordToDOM({...formData, id: tempId});
  
  // 2. Enviar al servidor
  google.script.run
    .withSuccessHandler(res => {
      // 3a. Reemplazar tempId con el ID real
      replaceCardId(tempId, res.data.id);
    })
    .withFailureHandler(err => {
      // 3b. Revertir si falla
      removeCard(tempId);
      showToast('Error al guardar', 'error');
    })
    .ctrl_registrarCambio(formData);
}
```

### 3. Debounce Mejorado + Búsqueda Progresiva

El debounce actual de [500ms](file:///c:/Users/usuario/Desktop/benjamin/APP-Gestion_PCs/index.html#L854) es correcto pero se puede mejorar:

```javascript
function debounceSearch() {
  clearTimeout(state.debounceTimer);
  const text = document.getElementById('searchText').value;
  
  // Filtro local inmediato (si ya tenemos datos en memoria)
  if (state.cachedRecords && text.length > 2) {
    const filtered = state.cachedRecords.filter(r => 
      r.descripcion.toLowerCase().includes(text.toLowerCase())
    );
    renderRecords(filtered);
  }
  
  // Filtro server-side con debounce
  state.debounceTimer = setTimeout(applyFilters, 500);
}
```

### 4. Atajos de Teclado

```javascript
document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.key === 'n') { e.preventDefault(); abrirNuevoRegistro(); }
  if (e.key === '/' && !isInputFocused()) { e.preventDefault(); focusSearch(); }
  if (e.key === 'Escape') { clearFilters(); }
});
```

---

## 🟢 Mejoras de Escalabilidad

### 1. Límite Actual de Google Sheets

| Recurso | Límite | Recomendación |
|---------|--------|---------------|
| Filas por hoja | 10 millones | Archivar > 5,000 registros |
| Llamadas API/día | 20,000 | Implementar caché |
| Tiempo de ejecución | 6 min | Paginar operaciones pesadas |
| Tamaño por celda | 50,000 chars | No guardar blobs |
| HTML response | 500KB | Separar webapp.html |

### 2. Estrategia de Archivado

```javascript
// Trigger mensual para archivar registros antiguos
function archivarRegistrosAntiguos() {
  const mesesRetencion = 6;
  const limite = new Date();
  limite.setMonth(limite.getMonth() - mesesRetencion);
  
  // Mover registros completados/anulados de > 6 meses a hoja "Archivo_YYYY"
}
```

### 3. PropertiesService para Configuración Dinámica

En vez de leer la hoja `Config` cada vez:

```javascript
function getConfigValue(key) {
  const props = PropertiesService.getScriptProperties();
  return props.getProperty(key);
}
```

---

## 📋 Orden de Implementación Recomendado

### Fase 1: Quick Wins (impacto inmediato, bajo riesgo)
- [ ] `ctrl_initSidebar()` — consolidar 3 llamadas en 1
- [ ] Caché en memoria por ejecución (`_executionCache`)
- [ ] Skeleton loading en index.html
- [ ] Debounce con filtro local

### Fase 2: Optimizaciones Core
- [ ] Separar webapp.html en partials
- [ ] CacheService para datos de catálogo (PCs, Tipos, Usuarios)
- [ ] Actualización optimista en guardar/eliminar
- [ ] Atajos de teclado

### Fase 3: Escalabilidad
- [ ] Archivado automático de registros antiguos
- [ ] Limpieza de soft-deleted > 90 días
- [ ] Índice de IDs en `_Cache`
- [ ] PropertiesService para config dinámica

### Fase 4: UX Premium
- [ ] Transiciones entre páginas
- [ ] Modal custom en vez de `confirm()`
- [ ] Panel de detalle expandible (en vez de abrir diálogo)
- [ ] Virtualización de lista en webapp.html
- [ ] Dark/Light mode toggle

---

## Open Questions

> [!IMPORTANT]
> **¿Cuántos registros tiene actualmente el Historial?** Si son <500, las optimizaciones de lectura selectiva pueden esperar. Si son >1,000, son urgentes.

> [!IMPORTANT]
> **¿Cuántos usuarios simultáneos usan el sistema?** Si son >5, el `CacheService.getScriptCache()` (compartido) será muy útil. Si es 1-2, el caché en memoria por ejecución es suficiente.

> [!IMPORTANT]
> **¿Quieres que implemente las mejoras en fases, empezando por la Fase 1?** O prefieres enfocarnos en un área específica (rendimiento, UX, o escalabilidad).

---

## Verification Plan

### Automated Tests
- Medir tiempos `console.time()` / `Logger.log()` antes y después de cada cambio
- Ejecutar con dataset de prueba de 500+ registros

### Manual Verification
- Comparar tiempos de carga del sidebar (antes vs después)
- Verificar que filtros y paginación siguen funcionando correctamente
- Probar con múltiples usuarios simultáneos
