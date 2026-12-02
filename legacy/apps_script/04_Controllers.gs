/**
 * @file 04_Controllers.gs
 * @description Controllers — Puente entre la UI (HTML sidebar) y la Service Layer.
 *              Todas las funciones expuestas aquí son llamadas desde el frontend
 *              mediante google.script.run.
 *
 *              Cada controller:
 *              1. Deserializa y sanitiza el input del cliente
 *              2. Llama al Service correspondiente
 *              3. Serializa y devuelve la respuesta
 *
 * IMPORTANTE: Las funciones de este archivo deben ser globales (no anidadas en IIFE)
 *             para que Apps Script las exponga al cliente HTML correctamente.
 */

// =============================================================================
// RESPONSE HELPERS
// =============================================================================

/**
 * Construye una respuesta de éxito estándar.
 * @param {*} data
 * @param {string} [message]
 * @returns {Object}
 */
/**
 * Construye una respuesta de éxito estándar.
 * @param {*} data
 * @param {string} [message]
 * @returns {Object}
 */
function _ok(data, message = 'OK') {
  let safeData = null;
  if (data !== undefined && data !== null) {
    // Convierte todo Date a String ISO y elimina funciones/objetos no serializables.
    // Esto previene fallos silenciosos de google.script.run
    safeData = JSON.parse(JSON.stringify(data));
  }
  return { success: true, data: safeData, message };
}


/**
 * Construye una respuesta de error estándar.
 * @param {string} message
 * @param {*} [data]
 * @returns {Object}
 */
function _err(message, data = null) {
  Logger.log(`[Controller Error] ${message}`);
  return { success: false, data, message };
}

/**
 * Wrapper de seguridad para todos los controllers.
 * Captura excepciones inesperadas y las convierte en respuestas de error.
 * @param {Function} fn
 * @returns {Object}
 */
function _safe(fn) {
  try {
    return fn();
  } catch (e) {
    Logger.log(`[Controller Exception] ${e.message}\n${e.stack}`);
    return _err(`Error interno: ${e.message}`);
  }
}


// =============================================================================
// HISTORIAL CONTROLLERS
// =============================================================================

/**
 * Guarda un nuevo registro de cambio/evento.
 * Llamado desde: dialog_form.html
 * @param {Object} formData
 * @returns {Object} {success, id, message}
 */
function ctrl_registrarCambio(formData) {
  return _safe(() => {
    const result = HistorialService.registrarCambio(formData);
    return result.success ? _ok({ id: result.id }, result.message) : _err(result.message);
  });
}

/**
 * Actualiza un registro existente.
 * Llamado desde: dialog_form.html (modo edición)
 * @param {string} id
 * @param {Object} formData
 * @returns {Object}
 */
function ctrl_editarRegistro(id, formData) {
  return _safe(() => {
    if (!id) return _err('ID de registro requerido.');
    const result = HistorialService.editarRegistro(id, formData);
    return result.success ? _ok(null, result.message) : _err(result.message);
  });
}

/**
 * Elimina (soft delete) un registro.
 * Llamado desde: index.html (botón eliminar)
 * @param {string} id
 * @returns {Object}
 */
function ctrl_eliminarRegistro(id) {
  return _safe(() => {
    if (!id) return _err('ID de registro requerido.');
    const result = HistorialService.eliminarRegistro(id);
    return result.success ? _ok(null, result.message) : _err(result.message);
  });
}

/**
 * Obtiene el historial con filtros y paginación.
 * Llamado desde: index.html
 * @param {Object} filters
 * @param {number} page
 * @param {number} pageSize
 * @returns {Object} {records, total, page, totalPages}
 */
function ctrl_listarHistorial(filters, page, pageSize) {
  return _safe(() => {
    const result = HistorialService.listar(filters || {}, page || 1, pageSize);
    return _ok(result);
  });
}

/**
 * Obtiene un registro por ID para el formulario de edición.
 * @param {string} id
 * @returns {Object}
 */
function ctrl_getRegistro(id) {
  return _safe(() => {
    const record = HistorialService.getById(id);
    if (!record) return _err(`Registro "${id}" no encontrado.`);
    return _ok(record);
  });
}

/**
 * Devuelve las opciones para poblar los filtros/dropdowns del sidebar.
 * Llamado al inicializar el sidebar.
 * @returns {Object}
 */
function ctrl_getFilterOptions() {
  return _safe(() => {
    const options = HistorialService.getFilterOptions();
    return _ok(options);
  });
}

/**
 * Devuelve estadísticas generales para el dashboard del sidebar.
 * @returns {Object}
 */
function ctrl_getEstadisticas() {
  return _safe(() => {
    const stats = HistorialService.getEstadisticas();
    return _ok(stats);
  });
}

/**
 * Inicialización unificada del sidebar.
 * Consolida las 3 llamadas iniciales (options + stats + records) en una sola
 * para reducir round-trips y aprovechar el caché en memoria por ejecución.
 * Llamado desde: index.html (al cargar)
 * @param {number} [page=1]     - Página inicial
 * @param {number} [pageSize]   - Registros por página
 * @returns {Object} {options, stats, list}
 */
function ctrl_initSidebar(page, pageSize) {
  return _safe(() => {
    const options = HistorialService.getFilterOptions();
    const stats   = HistorialService.getEstadisticas();
    const list    = HistorialService.listar({}, page || 1, pageSize);
    return _ok({ options, stats, list });
  });
}
/**
 * Devuelve resumen de cambios agrupados por PC para el drill-down del dashboard.
 * @param {Object} [filtro] - { estado, prioridad, esteMes }
 * @returns {Object} { success, data: Array<{pcId, pcNombre, area, total, ...}> }
 */
function ctrl_getResumenPorPC(filtro) {
  return _safe(() => {
    const resumen = HistorialService.getResumenPorPC(filtro || {});
    return _ok(resumen);
  });
}


// =============================================================================
// PC CONTROLLERS
// =============================================================================

/**
 * Registra un nuevo PC en el catálogo.
 * @param {Object} formData
 * @returns {Object}
 */
function ctrl_registrarPC(formData) {
  return _safe(() => {
    const result = PCService.registrarPC(formData);
    return result.success ? _ok({ pcId: result.pcId }, result.message) : _err(result.message);
  });
}

/**
 * Lista todos los PCs activos.
 * @returns {Object}
 */
function ctrl_listarPCs() {
  return _safe(() => {
    const pcs = PCService.listar();
    return _ok(pcs);
  });
}

/**
 * Lista todos los PCs como objetos planos y serializables para la Web App.
 * Mapea las filas crudas de Sheets a objetos con propiedades nombradas,
 * evitando problemas de serialización de Date objects via google.script.run.
 * Llamado desde: webapp.html (vista Equipos)
 * @returns {Object} { success, data: Array<PCObject> }
 */
/**
 * Lista todos los PCs como objetos planos y serializables para la Web App.
 * Mapea las filas crudas de Sheets a objetos con propiedades nombradas,
 * evitando problemas de serialización de Date objects via google.script.run.
 * Llamado desde: webapp.html (vista Equipos)
 * @returns {Object} { success, data: Array<PCObject> }
 */
function ctrl_listarPCsCompleto() {
  return _safe(() => {
    const cfg = Config.getInstance();
    const c   = cfg.cols.pcs;
    const rows = PCRepository.getAll();  // filas crudas (arrays)

    const pcs = rows.map(r => {
      let fAlta = '';
      try {
        if (r[c.FECHA_ALTA]) {
          const d = new Date(r[c.FECHA_ALTA]);
          if (!isNaN(d.getTime())) {
            fAlta = Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM/yyyy');
          }
        }
      } catch(e) {}

      return {
        pcId           : String(r[c.PC_ID]            || ''),
        nombreEquipo   : String(r[c.NOMBRE_EQUIPO]    || ''),
        tipo           : String(r[c.TIPO]             || ''),
        marca          : String(r[c.MARCA]            || ''),
        modelo         : String(r[c.MODELO]           || ''),
        serial         : String(r[c.SERIAL]           || ''),
        ip             : String(r[c.IP]               || ''),
        so             : String(r[c.SO]               || ''),
        usuarioAsignado: String(r[c.USUARIO_ASIGNADO] || ''),
        area           : String(r[c.AREA]             || ''),
        estado         : String(r[c.ESTADO]           || 'Activo'),
        fechaAlta      : fAlta,
        notas          : String(r[c.NOTAS]            || ''),
      };
    });

    Logger.log(`[ctrl_listarPCsCompleto] ${pcs.length} PCs devueltos.`);
    return _ok(pcs);
  });
}



/**
 * Devuelve SOLO la lista de PCs formateada para el dropdown del formulario.
 * Cada elemento: { pcId, label, usuario, area }
 * Llamado desde: dialog_form.html (selector de equipo)
 * @returns {Object} { success, data: Array<{pcId, label, usuario, area}> }
 */
function ctrl_getPCsDropdown() {
  return _safe(() => {
    const list = PCRepository.getDropdownList();
    Logger.log(`[ctrl_getPCsDropdown] ${list.length} PCs encontrados.`);
    return _ok(list);
  });
}

/**
 * Obtiene el historial de cambios de un PC específico.
 * @param {string} pcId
 * @returns {Object}
 */
function ctrl_getHistorialDePC(pcId) {
  return _safe(() => {
    if (!pcId) return _err('PC_ID requerido.');
    const records = PCService.getHistorialDePC(pcId);
    return _ok(records);
  });
}


// =============================================================================
// REPORTE CONTROLLERS
// =============================================================================

/**
 * Genera un reporte de exportación en una nueva hoja.
 * @param {Object} filters
 * @returns {Object}
 */
function ctrl_exportarReporte(filters) {
  return _safe(() => {
    const result = ReporteService.exportarAHoja(filters || {});
    return result.success ? _ok({ sheetName: result.sheetName }, result.message) : _err(result.message);
  });
}


// =============================================================================
// SETUP CONTROLLERS
// =============================================================================

/**
 * Verifica si el sistema fue inicializado.
 * @returns {Object} {initialized: boolean}
 */
function ctrl_checkSetup() {
  return _safe(() => {
    return _ok({ initialized: SetupService.estaInicializado() });
  });
}

/**
 * Inicializa el sistema (crea hojas, headers, datos de ejemplo).
 * @returns {Object}
 */
function ctrl_inicializar() {
  return _safe(() => {
    const msg = SetupService.inicializar();
    return _ok(null, msg);
  });
}

/**
 * Devuelve la configuración de UI para el sidebar.
 * @returns {Object}
 */
function ctrl_getUIConfig() {
  return _safe(() => {
    const cfg = Config.getInstance();
    return _ok({
      appName   : cfg.APP_NAME,
      version   : cfg.APP_VERSION,
      domain    : cfg.domain,
      pageSize  : cfg.ui.PAGE_SIZE,
    });
  });
}


