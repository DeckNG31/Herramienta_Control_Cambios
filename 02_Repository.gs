/**
 * @file 02_Repository.gs
 * @description Capa de acceso a datos — Repository Pattern.
 *              Toda interacción con Google Sheets ocurre ÚNICAMENTE aquí.
 *              El resto del código nunca toca SpreadsheetApp directamente.
 *
 * Repositorios expuestos:
 *   - HistorialRepository  → hoja "Historial"
 *   - PCRepository         → hoja "PCs"
 *   - CatalogoRepository   → hojas "Tipos_Cambio" y "Usuarios"
 */

// =============================================================================
// CACHÉ EN MEMORIA POR EJECUCIÓN
// =============================================================================

/**
 * Caché a nivel de ejecución del script.
 * Cada llamada google.script.run inicia una nueva ejecución, por lo que
 * este caché se limpia automáticamente. Evita leer la misma hoja múltiples
 * veces dentro de una sola operación del servidor.
 * @type {Object<string, Array<Array>>}
 */
const _executionCache = {};

/** Spreadsheet singleton para evitar llamadas redundantes a getActiveSpreadsheet(). */
let _ssInstance = null;
function _getSpreadsheet() {
  if (!_ssInstance) _ssInstance = SpreadsheetApp.getActiveSpreadsheet();
  return _ssInstance;
}

/**
 * Invalida la caché de una hoja específica (llamar tras insert/update/delete).
 * @param {string} sheetName
 */
function _invalidateCache(sheetName) {
  delete _executionCache[sheetName];
}

// =============================================================================
// BASE REPOSITORY — comportamiento común
// =============================================================================

/**
 * Crea un repositorio base con operaciones CRUD genéricas sobre una hoja.
 * @param {string} sheetName - Nombre de la hoja de destino.
 * @returns {Object} Repositorio base.
 */
function _createBaseRepository(sheetName) {
  const cfg = Config.getInstance();

  function _getSheet() {
    const ss = _getSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) throw new Error(`Hoja "${sheetName}" no encontrada. Ejecuta el setup primero.`);
    return sheet;
  }

  function _getAllData(sheet) {
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];                          // solo header o vacía
    return sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).getValues();
  }

  return {
    _getSheet,
    _getAllData,

    /**
     * Devuelve todas las filas como arrays.
     * Usa caché en memoria para evitar lecturas redundantes dentro
     * de la misma ejecución del script.
     * @returns {Array<Array>}
     */
    getAllRaw() {
      if (_executionCache[sheetName]) return _executionCache[sheetName];
      const sheet = _getSheet();
      const data = _getAllData(sheet);
      _executionCache[sheetName] = data;
      return data;
    },

    /**
     * Total de filas de datos (sin header).
     * @returns {number}
     */
    count() {
      // Usar caché si disponible para evitar llamada a Sheets
      if (_executionCache[sheetName]) return _executionCache[sheetName].length;
      const sheet = _getSheet();
      const last = sheet.getLastRow();
      return last > 1 ? last - 1 : 0;
    },
  };
}


// =============================================================================
// HISTORIAL REPOSITORY
// =============================================================================

const HistorialRepository = (() => {
  const cfg  = Config.getInstance();
  const NAME = cfg.sheets.HISTORIAL;
  const c    = cfg.cols.historial;
  const base = _createBaseRepository(NAME);

  function _getSheet() { return base._getSheet(); }

  /**
   * Busca el número de fila (1-indexed) donde el ID coincide.
   * Retorna -1 si no se encuentra.
   */
  function _findRowById(id) {
    const sheet = _getSheet();
    const data  = base._getAllData(sheet);
    for (let i = 0; i < data.length; i++) {
      if (data[i][c.ID] === id) return i + 2; // +2 = header + base-1
    }
    return -1;
  }

  return {

    // ── Lecturas ───────────────────────────────────────────────────────────

    /**
     * Obtiene todos los registros activos como arrays.
     * @param {boolean} [includeInactive=false]
     * @returns {Array<Array>}
     */
    getAll(includeInactive = false) {
      const rows = base.getAllRaw();
      if (includeInactive) return rows;
      return rows.filter(r => r[c.ACTIVO] !== false && r[c.ACTIVO] !== 'FALSE');
    },

    /**
     * Obtiene un registro por ID. Retorna null si no existe.
     * @param {string} id
     * @returns {Array|null}
     */
    getById(id) {
      const rows = base.getAllRaw();
      return rows.find(r => r[c.ID] === id) || null;
    },

    /**
     * Filtra registros según criterios múltiples.
     * @param {Object} filters
     * @param {string}  [filters.pcId]
     * @param {string}  [filters.tipoCambio]
     * @param {string}  [filters.estado]
     * @param {string}  [filters.prioridad]
     * @param {string}  [filters.responsable]
     * @param {string}  [filters.area]
     * @param {Date}    [filters.fechaDesde]
     * @param {Date}    [filters.fechaHasta]
     * @param {string}  [filters.texto]        búsqueda libre en descripción
     * @param {boolean} [filters.soloActivos=true]
     * @returns {Array<Array>}
     */
    query(filters = {}) {
      const soloActivos = filters.soloActivos !== false;
      let rows = base.getAllRaw();

      return rows.filter(r => {
        if (soloActivos && (r[c.ACTIVO] === false || r[c.ACTIVO] === 'FALSE')) return false;

        if (filters.pcId && r[c.PC_ID] !== filters.pcId) return false;

        if (filters.tipoCambio && r[c.TIPO_CAMBIO] !== filters.tipoCambio) return false;

        if (filters.estado && r[c.ESTADO] !== filters.estado) return false;

        if (filters.prioridad && r[c.PRIORIDAD] !== filters.prioridad) return false;

        if (filters.responsable &&
            !String(r[c.RESPONSABLE]).toLowerCase()
              .includes(filters.responsable.toLowerCase())) return false;

        if (filters.area && r[c.AREA] !== filters.area) return false;

        if (filters.fechaDesde) {
          const fe = r[c.FECHA_EVENTO];
          if (!fe || new Date(fe) < new Date(filters.fechaDesde)) return false;
        }

        if (filters.fechaHasta) {
          const fe = r[c.FECHA_EVENTO];
          if (!fe || new Date(fe) > new Date(filters.fechaHasta)) return false;
        }

        if (filters.texto) {
          const txt = filters.texto.toLowerCase();
          const desc = String(r[c.DESCRIPCION]).toLowerCase();
          const notas = String(r[c.NOTAS]).toLowerCase();
          const pc = String(r[c.PC_NOMBRE]).toLowerCase();
          if (!desc.includes(txt) && !notas.includes(txt) && !pc.includes(txt)) return false;
        }

        return true;
      });
    },

    // ── Escrituras ─────────────────────────────────────────────────────────

    /**
     * Inserta un nuevo registro al final de la hoja.
     * @param {Array} rowData - Array con los valores en el orden correcto.
     * @returns {number} Número de fila insertada.
     */
    insert(rowData) {
      const sheet   = _getSheet();
      const newRow  = sheet.getLastRow() + 1;
      sheet.getRange(newRow, 1, 1, rowData.length).setValues([rowData]);
      _applyRowFormatting(sheet, newRow, rowData);
      _invalidateCache(NAME);
      return newRow;
    },

    /**
     * Actualiza un registro existente por ID.
     * @param {string} id
     * @param {Array}  rowData - Array completo con los valores actualizados.
     * @returns {boolean} true si se actualizó, false si no se encontró.
     */
    update(id, rowData) {
      const rowNum = _findRowById(id);
      if (rowNum === -1) return false;
      const sheet = _getSheet();
      sheet.getRange(rowNum, 1, 1, rowData.length).setValues([rowData]);
      _applyRowFormatting(sheet, rowNum, rowData);
      _invalidateCache(NAME);
      return true;
    },

    /**
     * Soft delete: marca el registro como inactivo.
     * @param {string} id
     * @returns {boolean}
     */
    softDelete(id) {
      const rowNum = _findRowById(id);
      if (rowNum === -1) return false;
      const sheet = _getSheet();
      // Columna Q (Activo) → índice base-0 = 16, base-1 = 17
      sheet.getRange(rowNum, c.ACTIVO + 1).setValue(false);
      // Actualizar auditoría
      const userEmail = _getCurrentUserEmail();
      sheet.getRange(rowNum, c.MODIFICADO_POR + 1).setValue(userEmail);
      sheet.getRange(rowNum, c.MODIFICADO_EN  + 1).setValue(new Date());
      _invalidateCache(NAME);
      return true;
    },

    /**
     * Cuenta registros activos en total.
     * @returns {number}
     */
    count() { return this.getAll().length; },

    /**
     * Obtiene valores únicos de una columna (para filtros de UI).
     * @param {number} colIndex
     * @returns {Array<string>}
     */
    getUniqueValues(colIndex) {
      const rows = this.getAll();
      const set  = new Set(rows.map(r => r[colIndex]).filter(v => v !== ''));
      return Array.from(set).sort();
    },
  };

  // ── Helpers privados ────────────────────────────────────────────────────

  function _applyRowFormatting(sheet, rowNum, rowData) {
    const cfg    = Config.getInstance();
    const c      = cfg.cols.historial;
    const colors = cfg.colors;

    // Color por Prioridad
    const prioridad = rowData[c.PRIORIDAD];
    const prioColor = prioridad === 'Alta' ? colors.ALTA
                    : prioridad === 'Media' ? colors.MEDIA
                    : colors.BAJA;

    sheet.getRange(rowNum, c.PRIORIDAD + 1).setBackground(prioColor);

    // Color por Estado
    const estado = rowData[c.ESTADO];
    const estColor = estado === 'Completado'  ? colors.COMPLETADO
                   : estado === 'En Progreso' ? colors.EN_PROGRESO
                   : estado === 'Anulado'     ? colors.ANULADO
                   : colors.PENDIENTE;

    sheet.getRange(rowNum, c.ESTADO + 1).setBackground(estColor);
  }

  function _getCurrentUserEmail() {
    try { return Session.getActiveUser().getEmail() || 'sistema'; }
    catch(e) { return 'sistema'; }
  }
})();


// =============================================================================
// PC REPOSITORY
// =============================================================================

const PCRepository = (() => {
  const cfg  = Config.getInstance();
  const NAME = cfg.sheets.PCS;
  const c    = cfg.cols.pcs;
  const base = _createBaseRepository(NAME);

  function _getSheet() { return base._getSheet(); }

  function _findRowById(id) {
    const sheet = _getSheet();
    const data  = base._getAllData(sheet);
    for (let i = 0; i < data.length; i++) {
      if (data[i][c.PC_ID] === id) return i + 2;
    }
    return -1;
  }

  return {

    getAll(soloActivos = true) {
      const rows = base.getAllRaw();
      if (!soloActivos) return rows;
      return rows.filter(r => r[c.ESTADO] !== 'Baja');
    },

    getById(id) {
      const rows = base.getAllRaw();
      return rows.find(r => r[c.PC_ID] === id) || null;
    },

    getByNombre(nombre) {
      const rows = base.getAllRaw();
      const lower = nombre.toLowerCase();
      return rows.filter(r =>
        String(r[c.NOMBRE_EQUIPO]).toLowerCase().includes(lower)
      );
    },

    insert(rowData) {
      const sheet  = _getSheet();
      const newRow = sheet.getLastRow() + 1;
      sheet.getRange(newRow, 1, 1, rowData.length).setValues([rowData]);
      _invalidateCache(NAME);
      return newRow;
    },

    update(id, rowData) {
      const rowNum = _findRowById(id);
      if (rowNum === -1) return false;
      _getSheet().getRange(rowNum, 1, 1, rowData.length).setValues([rowData]);
      _invalidateCache(NAME);
      return true;
    },

    count() { return this.getAll().length; },

    /**
     * Devuelve lista para dropdown: [{pcId, label}]
     */
    getDropdownList() {
      return this.getAll().map(r => ({
        pcId : r[c.PC_ID],
        label: `${r[c.NOMBRE_EQUIPO]} — ${r[c.USUARIO_ASIGNADO] || 'Sin usuario'}`,
        area : r[c.AREA],
        usuario: r[c.USUARIO_ASIGNADO],
      }));
    },
  };
})();


// =============================================================================
// CATÁLOGO REPOSITORY — Tipos_Cambio y Usuarios
// =============================================================================

const CatalogoRepository = (() => {
  const cfg = Config.getInstance();

  return {

    /**
     * Devuelve todos los tipos de cambio activos.
     * @returns {Array<{tipo, subtipo, icono}>}
     */
    getTiposCambio() {
      const sheet = _getSpreadsheet()
                      .getSheetByName(cfg.sheets.TIPOS_CAMBIO);
      if (!sheet || sheet.getLastRow() < 2) return _defaultTiposCambio();

      const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
      const activos = data.filter(r => r[3] !== false && r[3] !== 'FALSE');
      return activos.map(r => ({ tipo: r[0], subtipo: r[1], icono: r[2] }));
    },

    /**
     * Devuelve todos los usuarios activos.
     * @returns {Array<{email, nombre, rol, area}>}
     */
    getUsuarios() {
      const c = cfg.cols.usuarios;
      const sheet = _getSpreadsheet()
                      .getSheetByName(cfg.sheets.USUARIOS);
      if (!sheet || sheet.getLastRow() < 2) return [];

      const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getValues();
      return data
        .filter(r => r[c.ACTIVO] !== false && r[c.ACTIVO] !== 'FALSE')
        .map(r => ({
          email : r[c.EMAIL],
          nombre: r[c.NOMBRE],
          rol   : r[c.ROL],
          area  : r[c.AREA],
        }));
    },

    /**
     * Devuelve lista de áreas únicas desde PCs y Historial.
     * @returns {Array<string>}
     */
    getAreas() {
      const pcs = PCRepository.getAll();
      const c   = cfg.cols.pcs;
      const set = new Set(pcs.map(r => r[c.AREA]).filter(Boolean));
      return Array.from(set).sort();
    },
  };

  function _defaultTiposCambio() {
    return [
      { tipo: 'Hardware',      subtipo: 'RAM',         icono: '🖥️' },
      { tipo: 'Hardware',      subtipo: 'Disco',       icono: '💾' },
      { tipo: 'Hardware',      subtipo: 'Fuente',      icono: '⚡' },
      { tipo: 'Hardware',      subtipo: 'Otro',        icono: '🔧' },
      { tipo: 'Software',      subtipo: 'Windows',     icono: '🪟' },
      { tipo: 'Software',      subtipo: 'Antivirus',   icono: '🛡️' },
      { tipo: 'Software',      subtipo: 'Aplicación',  icono: '📦' },
      { tipo: 'Software',      subtipo: 'Otro',        icono: '💿' },
      { tipo: 'Mantenimiento', subtipo: 'Limpieza',    icono: '🧹' },
      { tipo: 'Mantenimiento', subtipo: 'Diagnóstico', icono: '🔍' },
      { tipo: 'Incidencia',    subtipo: 'Error',       icono: '🚨' },
      { tipo: 'Incidencia',    subtipo: 'Falla',       icono: '⚠️' },
      { tipo: 'Otro',          subtipo: 'General',     icono: '📝' },
    ];
  }
})();
