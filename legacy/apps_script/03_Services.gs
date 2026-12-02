/**
 * @file 03_Services.gs
 * @description Service Layer — Lógica de negocio de la aplicación.
 *              Orquesta Repository + Factory, aplica reglas de negocio
 *              y expone operaciones de alto nivel a los Controllers.
 *
 * Servicios:
 *   - HistorialService  → gestión del historial de cambios
 *   - PCService         → gestión del catálogo de equipos
 *   - ReporteService    → exportación y estadísticas
 *   - SetupService      → inicialización del spreadsheet
 */

// =============================================================================
// HISTORIAL SERVICE
// =============================================================================

const HistorialService = (() => {
  const cfg = Config.getInstance();

  return {

    /**
     * Registra un nuevo evento de cambio/actualización.
     * @param {Object} formData - Datos del formulario HTML.
     * @returns {{success: boolean, id: string, message: string}}
     */
    registrarCambio(formData) {
      try {
        // 1. Construir y validar el record (Factory)
        const record = RecordFactory.createHistorialRecord(formData);

        // 2. Enriquecer con datos del PC desde el catálogo
        const pcRow = PCRepository.getById(record.pcId);
        let enriched = record;
        if (pcRow) {
          const pcModel = RecordFactory.fromPCRow(pcRow);
          enriched = Object.freeze({
            ...record,
            pcNombre : pcModel.nombreEquipo,
            usuarioPC: pcModel.usuarioAsignado,
            area     : record.area || pcModel.area,
          });
        }

        // 3. Convertir a array de fila y persistir
        const rowData = RecordFactory.toHistorialRow(enriched);
        const rowNum  = HistorialRepository.insert(rowData);

        Logger.log(`[HistorialService] Registro insertado: ID=${enriched.id}, fila=${rowNum}`);

        return { success: true, id: enriched.id, message: 'Registro guardado correctamente.' };

      } catch (e) {
        Logger.log(`[HistorialService.registrarCambio] Error: ${e.message}`);
        return { success: false, id: null, message: e.message };
      }
    },

    /**
     * Edita un registro existente.
     * @param {string} id - UUID del registro a editar.
     * @param {Object} formData - Nuevos valores (parciales o completos).
     * @returns {{success: boolean, message: string}}
     */
    editarRegistro(id, formData) {
      try {
        // Recuperar registro actual
        const existingRow = HistorialRepository.getById(id);
        if (!existingRow) return { success: false, message: `Registro ID "${id}" no encontrado.` };

        const existing = RecordFactory.fromHistorialRow(existingRow);

        // Mezclar datos existentes con los nuevos (merge)
        const merged = { ...existing, ...formData, id };

        // Revalidar con Factory
        const record  = RecordFactory.createHistorialRecord(merged);
        const rowData = RecordFactory.toHistorialRow(record);

        const ok = HistorialRepository.update(id, rowData);
        if (!ok) return { success: false, message: 'No se pudo actualizar el registro.' };

        return { success: true, message: 'Registro actualizado correctamente.' };

      } catch (e) {
        Logger.log(`[HistorialService.editarRegistro] Error: ${e.message}`);
        return { success: false, message: e.message };
      }
    },

    /**
     * Elimina lógicamente un registro (soft delete).
     * @param {string} id
     * @returns {{success: boolean, message: string}}
     */
    eliminarRegistro(id) {
      try {
        const ok = HistorialRepository.softDelete(id);
        if (!ok) return { success: false, message: `Registro "${id}" no encontrado.` };
        return { success: true, message: 'Registro eliminado correctamente.' };
      } catch (e) {
        return { success: false, message: e.message };
      }
    },

    /**
     * Obtiene el historial filtrado y lo devuelve como objetos del dominio.
     * @param {Object} filters - Ver HistorialRepository.query()
     * @param {number} [page=1]    - Página (1-indexed)
     * @param {number} [pageSize]  - Registros por página
     * @returns {{records: Array, total: number, page: number, totalPages: number}}
     */
    listar(filters = {}, page = 1, pageSize = null) {
      const size = pageSize || cfg.ui.PAGE_SIZE;
      const rows = HistorialRepository.query(filters);

      // Ordenar por fecha de evento descendente
      rows.sort((a, b) => {
        const fa = a[cfg.cols.historial.FECHA_EVENTO];
        const fb = b[cfg.cols.historial.FECHA_EVENTO];
        return new Date(fb) - new Date(fa);
      });

      const total      = rows.length;
      const totalPages = Math.max(1, Math.ceil(total / size));
      const safePage   = Math.min(Math.max(1, page), totalPages);
      const start      = (safePage - 1) * size;
      const slice      = rows.slice(start, start + size);

      const records = slice.map(r => RecordFactory.fromHistorialRow(r));

      return { records, total, page: safePage, totalPages };
    },

    /**
     * Obtiene un registro por ID como objeto de dominio.
     * @param {string} id
     * @returns {Object|null}
     */
    getById(id) {
      const row = HistorialRepository.getById(id);
      return row ? RecordFactory.fromHistorialRow(row) : null;
    },

    /**
     * Devuelve valores únicos para poblar los dropdowns de filtros.
     * @returns {Object}
     */
    getFilterOptions() {
      const c = cfg.cols.historial;
      return {
        pcs         : PCRepository.getDropdownList(),
        tiposCambio : cfg.domain.TIPOS_CAMBIO,
        estados     : cfg.domain.ESTADOS_EVENTO,
        prioridades : cfg.domain.PRIORIDADES,
        responsables: HistorialRepository.getUniqueValues(c.RESPONSABLE),
        areas       : HistorialRepository.getUniqueValues(c.AREA),
      };
    },

    /**
     * Devuelve estadísticas generales del historial.
     * @returns {Object}
     */
    getEstadisticas() {
      const rows   = HistorialRepository.getAll();
      const c      = cfg.cols.historial;
      const hoy    = new Date();
      const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1); // primer día del mes

      const total = rows.length;
      const esteMes = rows.filter(r => {
        const fe = r[c.FECHA_EVENTO];
        return fe && new Date(fe) >= inicio;
      }).length;

      const porTipo = {};
      const porEstado = {};
      const porPrioridad = {};

      rows.forEach(r => {
        const tipo      = r[c.TIPO_CAMBIO]  || 'Sin tipo';
        const estado    = r[c.ESTADO]        || 'Sin estado';
        const prioridad = r[c.PRIORIDAD]     || 'Sin prioridad';
        porTipo[tipo]           = (porTipo[tipo]           || 0) + 1;
        porEstado[estado]       = (porEstado[estado]       || 0) + 1;
        porPrioridad[prioridad] = (porPrioridad[prioridad] || 0) + 1;
      });

      return {
        total,
        esteMes,
        pendientes  : porEstado['Pendiente']    || 0,
        enProgreso  : porEstado['En Progreso']  || 0,
        completados : porEstado['Completado']   || 0,
        altaPrioridad: porPrioridad['Alta']     || 0,
        porTipo,
        porEstado,
        porPrioridad,
        totalPCs    : PCRepository.count(),
      };
    },
    /**
     * Devuelve un resumen de cambios agrupados por PC.
     * Usado por el dashboard para el drill-down al hacer clic en las stats.
     * @param {Object} [filtro] - Filtro flexible: { estado, prioridad, esteMes }
     * @returns {Array<{pcId, pcNombre, area, total, pendientes, enProgreso, completados, altaPrioridad}>}
     */
    getResumenPorPC(filtro) {
      const rows = HistorialRepository.getAll();
      const c    = cfg.cols.historial;
      const map  = {};
      const f    = filtro || {};

      // Calcular inicio del mes actual si se filtra por "esteMes"
      let inicioMes = null;
      if (f.esteMes) {
        const hoy = new Date();
        inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      }

      rows.forEach(r => {
        const pcId   = r[c.PC_ID] || 'Sin PC';
        const estado = r[c.ESTADO] || 'Sin estado';
        const prio   = r[c.PRIORIDAD] || 'Baja';

        // Aplicar filtros
        if (f.estado && estado !== f.estado) return;
        if (f.prioridad && prio !== f.prioridad) return;
        if (inicioMes) {
          const fe = r[c.FECHA_EVENTO];
          if (!fe || new Date(fe) < inicioMes) return;
        }

        if (!map[pcId]) {
          map[pcId] = {
            pcId,
            pcNombre   : r[c.PC_NOMBRE] || pcId,
            area       : r[c.AREA] || '—',
            total      : 0,
            pendientes : 0,
            enProgreso : 0,
            completados: 0,
            altaPrioridad: 0,
          };
        }
        const entry = map[pcId];
        entry.total++;
        if (estado === 'Pendiente')    entry.pendientes++;
        if (estado === 'En Progreso')  entry.enProgreso++;
        if (estado === 'Completado')   entry.completados++;
        if (prio   === 'Alta')         entry.altaPrioridad++;
      });

      return Object.values(map).sort((a, b) => b.total - a.total);
    },
  };
})();


// =============================================================================
// PC SERVICE
// =============================================================================

const PCService = (() => {
  return {

    /**
     * Registra un nuevo PC en el catálogo.
     * @param {Object} formData
     * @returns {{success: boolean, pcId: string, message: string}}
     */
    registrarPC(formData) {
      try {
        const record  = RecordFactory.createPCRecord(formData);
        const rowData = RecordFactory.toPCRow(record);
        PCRepository.insert(rowData);
        return { success: true, pcId: record.pcId, message: 'PC registrado correctamente.' };
      } catch (e) {
        return { success: false, pcId: null, message: e.message };
      }
    },

    /**
     * Edita un PC existente.
     * @param {string} pcId
     * @param {Object} formData
     * @returns {{success: boolean, message: string}}
     */
    editarPC(pcId, formData) {
      try {
        const existingRow = PCRepository.getById(pcId);
        if (!existingRow) return { success: false, message: `PC "${pcId}" no encontrado.` };

        const existing = RecordFactory.fromPCRow(existingRow);
        const merged   = { ...existing, ...formData, pcId };
        const record   = RecordFactory.createPCRecord(merged);
        const rowData  = RecordFactory.toPCRow(record);

        PCRepository.update(pcId, rowData);
        return { success: true, message: 'PC actualizado correctamente.' };
      } catch (e) {
        return { success: false, message: e.message };
      }
    },

    /**
     * Obtiene todos los PCs para listar en la UI.
     * @returns {Array<Object>}
     */
    listar() {
      return PCRepository.getAll().map(r => RecordFactory.fromPCRow(r));
    },

    /**
     * Devuelve la lista de PCs para dropdown.
     * @returns {Array<{pcId, label, area, usuario}>}
     */
    getDropdownList() {
      return PCRepository.getDropdownList();
    },

    /**
     * Obtiene el historial completo de un PC específico.
     * @param {string} pcId
     * @returns {Array<Object>}
     */
    getHistorialDePC(pcId) {
      return HistorialService.listar({ pcId }, 1, 999).records;
    },
  };
})();


// =============================================================================
// REPORTE SERVICE
// =============================================================================

const ReporteService = (() => {
  const cfg = Config.getInstance();

  return {

    /**
     * Crea una hoja temporal con los resultados de un filtro para exportar.
     * @param {Object} filters
     * @returns {{success: boolean, sheetName: string, message: string}}
     */
    exportarAHoja(filters = {}) {
      try {
        const rows = HistorialRepository.query(filters);
        if (rows.length === 0) {
          return { success: false, message: 'No hay registros para exportar con los filtros aplicados.' };
        }

        const ss        = SpreadsheetApp.getActiveSpreadsheet();
        const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmm');
        const sheetName = `Reporte_${timestamp}`;

        // Eliminar hoja previa si existe
        const existing = ss.getSheetByName(sheetName);
        if (existing) ss.deleteSheet(existing);

        const sheet = ss.insertSheet(sheetName);

        // Header
        const headers = cfg.headers.historial;
        const hRange  = sheet.getRange(1, 1, 1, headers.length);
        hRange.setValues([headers]);
        hRange.setBackground(cfg.colors.HEADER_BG)
              .setFontColor(cfg.colors.HEADER_FG)
              .setFontWeight('bold');

        // Datos
        sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);

        // Ajustar columnas
        sheet.autoResizeColumns(1, headers.length);

        // Congelar header
        sheet.setFrozenRows(1);

        return { success: true, sheetName, message: `Reporte creado: "${sheetName}" con ${rows.length} registros.` };

      } catch (e) {
        return { success: false, message: e.message };
      }
    },
  };
})();


// =============================================================================
// SETUP SERVICE — Inicialización del Spreadsheet
// =============================================================================

const SetupService = (() => {
  const cfg = Config.getInstance();

  return {

    /**
     * Inicializa todas las hojas del sistema con sus headers y datos de ejemplo.
     * Idempotente: no destruye hojas existentes.
     * @returns {string} Mensaje de resultado.
     */
    inicializar() {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const results = [];

      results.push(_setupSheet(ss, cfg.sheets.HISTORIAL,    cfg.headers.historial,    []));
      results.push(_setupSheet(ss, cfg.sheets.PCS,          cfg.headers.pcs,          _samplePCs()));
      results.push(_setupSheet(ss, cfg.sheets.TIPOS_CAMBIO, cfg.headers.tiposCambio,  _defaultTiposCambio()));
      results.push(_setupSheet(ss, cfg.sheets.USUARIOS,     cfg.headers.usuarios,     []));
      results.push(_setupSheet(ss, cfg.sheets.CONFIG,       cfg.headers.config,       _defaultConfig()));

      // Hoja de caché (oculta)
      _setupCacheSheet(ss);

      // Aplicar formatos globales
      _applyGlobalFormatting(ss);

      Logger.log('[SetupService] Inicialización completada.');
      return `✅ Sistema inicializado correctamente.\n${results.join('\n')}`;
    },

    /**
     * Verifica si el sistema ya fue inicializado.
     * @returns {boolean}
     */
    estaInicializado() {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      return !!ss.getSheetByName(cfg.sheets.HISTORIAL);
    },
  };

  // ── Helpers internos ──────────────────────────────────────────────────────

  function _setupSheet(ss, name, headers, sampleData) {
    let sheet = ss.getSheetByName(name);

    if (!sheet) {
      sheet = ss.insertSheet(name);
      Logger.log(`[Setup] Hoja creada: "${name}"`);
    }

    // Escribir headers si la hoja está vacía
    if (sheet.getLastRow() === 0) {
      const hRange = sheet.getRange(1, 1, 1, headers.length);
      hRange.setValues([headers]);
      hRange.setBackground(cfg.colors.HEADER_BG)
            .setFontColor(cfg.colors.HEADER_FG)
            .setFontWeight('bold')
            .setFontSize(11);

      sheet.setFrozenRows(1);

      if (sampleData.length > 0) {
        sheet.getRange(2, 1, sampleData.length, sampleData[0].length)
             .setValues(sampleData);
      }
      return `  ✔ "${name}" creada con ${sampleData.length} registros de ejemplo.`;
    }

    return `  ℹ️ "${name}" ya existía, no se modificó.`;
  }

  function _setupCacheSheet(ss) {
    let cache = ss.getSheetByName(cfg.sheets.CACHE);
    if (!cache) {
      cache = ss.insertSheet(cfg.sheets.CACHE);
      cache.hideSheet();
    }
  }

  function _applyGlobalFormatting(ss) {
    // Ancho de columnas en Historial
    const hist = ss.getSheetByName(cfg.sheets.HISTORIAL);
    if (hist) {
      hist.setColumnWidth(1, 200);   // ID
      hist.setColumnWidth(2, 140);   // Fecha Registro
      hist.setColumnWidth(3, 120);   // Fecha Evento
      hist.setColumnWidth(10, 300);  // Descripción
      hist.setColumnWidth(14, 200);  // Notas
    }
  }

  function _samplePCs() {
    const now = new Date();
    return [
      ['PC-001', 'DESKTOP-ADMIN01', 'Desktop',    'HP',    'EliteDesk 800', 'SN-001', '192.168.1.10', 'Windows 11 Pro', 'Juan García',    'Administración', 'Activo', now, ''],
      ['PC-002', 'LAPTOP-VENTAS01', 'Laptop',     'Dell',  'Latitude 5420', 'SN-002', '192.168.1.11', 'Windows 11 Pro', 'María López',    'Ventas',         'Activo', now, ''],
      ['PC-003', 'DESKTOP-IT01',    'Desktop',    'Lenovo','ThinkCentre',   'SN-003', '192.168.1.12', 'Windows 11 Pro', 'Carlos Martínez','IT',             'Activo', now, ''],
      ['PC-004', 'SRV-PRINCIPAL',   'Servidor',   'Dell',  'PowerEdge R740','SN-004', '192.168.1.1',  'Windows Server', 'IT',             'IT',             'Activo', now, 'Servidor principal'],
      ['PC-005', 'LAPTOP-RRHH01',   'Laptop',     'HP',    'ProBook 450',   'SN-005', '192.168.1.13', 'Windows 11 Pro', 'Ana Torres',     'RRHH',           'Activo', now, ''],
    ];
  }

  function _defaultTiposCambio() {
    return [
      ['Hardware',      'RAM',          '🖥️', true],
      ['Hardware',      'Disco',        '💾', true],
      ['Hardware',      'Fuente',       '⚡', true],
      ['Hardware',      'CPU',          '🔲', true],
      ['Hardware',      'GPU',          '🎮', true],
      ['Hardware',      'Teclado',      '⌨️', true],
      ['Hardware',      'Monitor',      '🖥', true],
      ['Hardware',      'Otro',         '🔧', true],
      ['Software',      'Windows',      '🪟', true],
      ['Software',      'Antivirus',    '🛡️', true],
      ['Software',      'Office',       '📊', true],
      ['Software',      'Drivers',      '🔌', true],
      ['Software',      'Aplicación',   '📦', true],
      ['Software',      'Otro',         '💿', true],
      ['Mantenimiento', 'Limpieza',     '🧹', true],
      ['Mantenimiento', 'Diagnóstico',  '🔍', true],
      ['Mantenimiento', 'Backup',       '💿', true],
      ['Incidencia',    'Error',        '🚨', true],
      ['Incidencia',    'Falla',        '⚠️', true],
      ['Incidencia',    'Lentitud',     '🐢', true],
      ['Otro',          'General',      '📝', true],
    ];
  }

  function _defaultConfig() {
    return [
      ['APP_NAME',    'Sistema de Control de PCs', 'Nombre de la aplicación'],
      ['VERSION',     '1.0.0',                     'Versión actual'],
      ['SETUP_DATE',  new Date().toISOString(),     'Fecha de inicialización'],
      ['PAGE_SIZE',   '50',                         'Registros por página en el sidebar'],
    ];
  }
})();
