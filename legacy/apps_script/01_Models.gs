/**
 * @file 01_Models.gs
 * @description Clases de dominio y Factory Pattern.
 *              Define la estructura de los objetos de negocio y provee
 *              métodos de construcción/validación centralizados.
 *
 * Patrones aplicados:
 *   - Factory Method: RecordFactory crea instancias validadas
 *   - Value Object: objetos inmutables de dominio
 */

// =============================================================================
// FACTORY PRINCIPAL
// =============================================================================

const RecordFactory = (() => {
  const cfg = Config.getInstance();

  // ── Validaciones internas ──────────────────────────────────────────────

  function _required(value, fieldName) {
    if (value === null || value === undefined || String(value).trim() === '') {
      throw new Error(`El campo "${fieldName}" es obligatorio.`);
    }
    return String(value).trim();
  }

  function _optional(value, defaultVal = '') {
    return (value !== null && value !== undefined) ? String(value).trim() : defaultVal;
  }

  function _toDate(value) {
    if (!value) return new Date();
    if (value instanceof Date) return value;
    const d = new Date(value);
    if (isNaN(d.getTime())) throw new Error(`Fecha inválida: "${value}"`);
    return d;
  }

  function _toBoolean(value) {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') return value.toLowerCase() !== 'false' && value !== '0';
    return Boolean(value);
  }

  function _validateEnum(value, enumList, fieldName) {
    const v = _optional(value);
    if (v && !enumList.includes(v)) {
      throw new Error(`Valor inválido "${v}" para "${fieldName}". Opciones: ${enumList.join(', ')}`);
    }
    return v;
  }

  // ── Interfaces públicas ────────────────────────────────────────────────

  return {

    /**
     * Crea un objeto HistorialRecord validado a partir de datos crudos.
     * @param {Object} raw - Datos del formulario o de la hoja.
     * @returns {Object} Registro normalizado listo para persistir.
     */
    createHistorialRecord(raw) {
      const now = new Date();
      const userEmail = (() => {
        try { return Session.getActiveUser().getEmail() || 'sistema'; }
        catch(e) { return 'sistema'; }
      })();

      return Object.freeze({
        id            : raw.id || Utils.generateUUID(),
        fechaRegistro : raw.fechaRegistro ? _toDate(raw.fechaRegistro) : now,
        fechaEvento   : _toDate(raw.fechaEvento || raw.fecha_evento || now),
        pcId          : _required(raw.pcId || raw.pc_id, 'PC_ID'),
        pcNombre      : _optional(raw.pcNombre || raw.pc_nombre),
        usuarioPC     : _optional(raw.usuarioPC || raw.usuario_pc),
        area          : _optional(raw.area),
        tipoCambio    : _required(raw.tipoCambio || raw.tipo_cambio, 'Tipo de Cambio'),
        subtipo       : _optional(raw.subtipo),
        descripcion   : _required(raw.descripcion, 'Descripción'),
        responsable   : _required(raw.responsable, 'Responsable'),
        estado        : _validateEnum(
                          raw.estado || 'Pendiente',
                          cfg.domain.ESTADOS_EVENTO,
                          'Estado'
                        ) || 'Pendiente',
        prioridad     : _validateEnum(
                          raw.prioridad || 'Media',
                          cfg.domain.PRIORIDADES,
                          'Prioridad'
                        ) || 'Media',
        notas         : _optional(raw.notas),
        modificadoPor : userEmail,
        modificadoEn  : now,
        activo        : raw.activo !== undefined ? _toBoolean(raw.activo) : true,
      });
    },

    /**
     * Crea un objeto PCRecord validado.
     * @param {Object} raw
     * @returns {Object}
     */
    createPCRecord(raw) {
      return Object.freeze({
        pcId           : raw.pcId || Utils.generateUUID(),
        nombreEquipo   : _required(raw.nombreEquipo || raw.nombre_equipo, 'Nombre del Equipo'),
        tipo           : _validateEnum(raw.tipo, cfg.domain.TIPOS_PC, 'Tipo') || 'Desktop',
        marca          : _optional(raw.marca),
        modelo         : _optional(raw.modelo),
        serial         : _optional(raw.serial),
        ip             : _optional(raw.ip),
        so             : _optional(raw.so),
        usuarioAsignado: _optional(raw.usuarioAsignado || raw.usuario_asignado),
        area           : _optional(raw.area),
        estado         : _validateEnum(
                           raw.estado || 'Activo',
                           cfg.domain.ESTADOS_PC,
                           'Estado'
                         ) || 'Activo',
        fechaAlta      : raw.fechaAlta ? _toDate(raw.fechaAlta) : new Date(),
        notas          : _optional(raw.notas),
      });
    },

    /**
     * Reconstruye un HistorialRecord desde un array de celdas de Sheets.
     * @param {Array} row - Fila completa de la hoja Historial.
     * @returns {Object}
     */
    fromHistorialRow(row) {
      const c = cfg.cols.historial;
      return Object.freeze({
        id            : _optional(row[c.ID]),
        fechaRegistro : row[c.FECHA_REGISTRO] ? new Date(row[c.FECHA_REGISTRO]) : null,
        fechaEvento   : row[c.FECHA_EVENTO]   ? new Date(row[c.FECHA_EVENTO])   : null,
        pcId          : _optional(row[c.PC_ID]),
        pcNombre      : _optional(row[c.PC_NOMBRE]),
        usuarioPC     : _optional(row[c.USUARIO_PC]),
        area          : _optional(row[c.AREA]),
        tipoCambio    : _optional(row[c.TIPO_CAMBIO]),
        subtipo       : _optional(row[c.SUBTIPO]),
        descripcion   : _optional(row[c.DESCRIPCION]),
        responsable   : _optional(row[c.RESPONSABLE]),
        estado        : _optional(row[c.ESTADO]),
        prioridad     : _optional(row[c.PRIORIDAD]),
        notas         : _optional(row[c.NOTAS]),
        modificadoPor : _optional(row[c.MODIFICADO_POR]),
        modificadoEn  : row[c.MODIFICADO_EN] ? new Date(row[c.MODIFICADO_EN]) : null,
        activo        : _toBoolean(row[c.ACTIVO]),
      });
    },

    /**
     * Reconstruye un PCRecord desde un array de celdas de Sheets.
     * @param {Array} row
     * @returns {Object}
     */
    fromPCRow(row) {
      const c = cfg.cols.pcs;
      return Object.freeze({
        pcId           : _optional(row[c.PC_ID]),
        nombreEquipo   : _optional(row[c.NOMBRE_EQUIPO]),
        tipo           : _optional(row[c.TIPO]),
        marca          : _optional(row[c.MARCA]),
        modelo         : _optional(row[c.MODELO]),
        serial         : _optional(row[c.SERIAL]),
        ip             : _optional(row[c.IP]),
        so             : _optional(row[c.SO]),
        usuarioAsignado: _optional(row[c.USUARIO_ASIGNADO]),
        area           : _optional(row[c.AREA]),
        estado         : _optional(row[c.ESTADO]),
        fechaAlta      : row[c.FECHA_ALTA] ? new Date(row[c.FECHA_ALTA]) : null,
        notas          : _optional(row[c.NOTAS]),
      });
    },

    /**
     * Convierte un HistorialRecord en un array de celdas para escribir en Sheets.
     * @param {Object} record
     * @returns {Array}
     */
    toHistorialRow(record) {
      return [
        record.id,
        record.fechaRegistro,
        record.fechaEvento,
        record.pcId,
        record.pcNombre,
        record.usuarioPC,
        record.area,
        record.tipoCambio,
        record.subtipo,
        record.descripcion,
        record.responsable,
        record.estado,
        record.prioridad,
        record.notas,
        record.modificadoPor,
        record.modificadoEn,
        record.activo,
      ];
    },

    /**
     * Convierte un PCRecord en un array de celdas.
     * @param {Object} record
     * @returns {Array}
     */
    toPCRow(record) {
      return [
        record.pcId,
        record.nombreEquipo,
        record.tipo,
        record.marca,
        record.modelo,
        record.serial,
        record.ip,
        record.so,
        record.usuarioAsignado,
        record.area,
        record.estado,
        record.fechaAlta,
        record.notas,
      ];
    },
  };
})();
