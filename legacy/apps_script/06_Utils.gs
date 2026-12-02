/**
 * @file 06_Utils.gs
 * @description Utilidades compartidas: generación de IDs, formateo de fechas,
 *              sanitización de inputs y helpers de logging.
 */

// =============================================================================
// UTILIDADES GENERALES
// =============================================================================

const Utils = (() => {

  return {

    // ── Generación de IDs ────────────────────────────────────────────────

    /**
     * Genera un UUID v4 simple y único.
     * @returns {string} UUID en formato xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
     */
    generateUUID() {
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });
    },

    /**
     * Genera un ID de PC secuencial con prefijo.
     * Ejemplo: PC-006
     * @param {number} count - Número actual de PCs
     * @returns {string}
     */
    generatePCId(count) {
      return `PC-${String(count + 1).padStart(3, '0')}`;
    },


    // ── Formateo de fechas ────────────────────────────────────────────────

    /**
     * Formatea una fecha para mostrar en la UI (dd/mm/yyyy HH:MM).
     * @param {Date|string} date
     * @returns {string}
     */
    formatDateTime(date) {
      if (!date) return '—';
      try {
        return Utilities.formatDate(
          new Date(date),
          Session.getScriptTimeZone(),
          'dd/MM/yyyy HH:mm'
        );
      } catch (e) { return String(date); }
    },

    /**
     * Formatea solo la fecha (dd/mm/yyyy).
     * @param {Date|string} date
     * @returns {string}
     */
    formatDate(date) {
      if (!date) return '—';
      try {
        return Utilities.formatDate(
          new Date(date),
          Session.getScriptTimeZone(),
          'dd/MM/yyyy'
        );
      } catch (e) { return String(date); }
    },

    /**
     * Convierte una fecha a formato ISO para inputs HTML type="date".
     * @param {Date|string} date
     * @returns {string} yyyy-MM-dd
     */
    toInputDate(date) {
      if (!date) return '';
      try {
        return Utilities.formatDate(
          new Date(date),
          Session.getScriptTimeZone(),
          'yyyy-MM-dd'
        );
      } catch (e) { return ''; }
    },

    /**
     * Devuelve el inicio del día de hoy.
     * @returns {Date}
     */
    today() {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return d;
    },

    /**
     * Devuelve la fecha de hace N días.
     * @param {number} n
     * @returns {Date}
     */
    daysAgo(n) {
      const d = this.today();
      d.setDate(d.getDate() - n);
      return d;
    },


    // ── Sanitización ──────────────────────────────────────────────────────

    /**
     * Elimina caracteres HTML peligrosos (prevención XSS básica).
     * @param {string} str
     * @returns {string}
     */
    sanitizeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
    },

    /**
     * Trunca un texto a N caracteres con elipsis.
     * @param {string} str
     * @param {number} max
     * @returns {string}
     */
    truncate(str, max = 80) {
      if (!str) return '';
      const s = String(str);
      return s.length > max ? s.substring(0, max) + '…' : s;
    },

    /**
     * Convierte un objeto a JSON seguro (sin referencias circulares).
     * @param {*} obj
     * @returns {string}
     */
    toJSON(obj) {
      try {
        return JSON.stringify(obj, (_key, value) => {
          if (value instanceof Date) return value.toISOString();
          return value;
        });
      } catch (e) {
        return '{}';
      }
    },


    // ── Logging estructurado ──────────────────────────────────────────────

    /**
     * Log con nivel y módulo.
     * @param {string} level - INFO | WARN | ERROR
     * @param {string} module - nombre del módulo
     * @param {string} message
     * @param {*} [data]
     */
    log(level, module, message, data) {
      const ts  = new Date().toISOString();
      const msg = `[${ts}] [${level}] [${module}] ${message}`;
      if (data !== undefined) {
        Logger.log(`${msg}\n${JSON.stringify(data)}`);
      } else {
        Logger.log(msg);
      }
    },

    /**
     * Shorthand para log INFO.
     */
    logInfo(module, message, data) {
      this.log('INFO', module, message, data);
    },

    /**
     * Shorthand para log ERROR.
     */
    logError(module, message, data) {
      this.log('ERROR', module, message, data);
    },


    // ── Miscelánea ────────────────────────────────────────────────────────

    /**
     * Agrupa un array de objetos por una clave.
     * @param {Array} arr
     * @param {string} key
     * @returns {Object}
     */
    groupBy(arr, key) {
      return arr.reduce((acc, item) => {
        const k = item[key] || 'Sin categoría';
        if (!acc[k]) acc[k] = [];
        acc[k].push(item);
        return acc;
      }, {});
    },

    /**
     * Verifica si un email tiene formato válido.
     * @param {string} email
     * @returns {boolean}
     */
    isValidEmail(email) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email));
    },

    /**
     * Construye un objeto de respuesta paginada.
     * @param {Array} data
     * @param {number} page
     * @param {number} pageSize
     * @returns {{data, total, page, totalPages}}
     */
    paginate(data, page = 1, pageSize = 50) {
      const total      = data.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage   = Math.min(Math.max(1, page), totalPages);
      const start      = (safePage - 1) * pageSize;
      return {
        data      : data.slice(start, start + pageSize),
        total,
        page      : safePage,
        totalPages,
      };
    },
  };
})();
