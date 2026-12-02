/**
 * @file 00_Config.gs
 * @description Módulo de configuración global — Patrón Singleton.
 *              Centraliza todos los nombres de hojas, índices de columnas
 *              y parámetros de la aplicación para evitar "magic strings".
 *
 * USO:
 *   const cfg = Config.getInstance();
 *   cfg.sheets.HISTORIAL  // → 'Historial'
 *   cfg.cols.historial.ID // → 0  (índice base-0)
 */

// =============================================================================
// SINGLETON DE CONFIGURACIÓN
// =============================================================================

const Config = (() => {
  let _instance = null;

  /**
   * Construye el objeto de configuración interno.
   * @returns {Object} Configuración completa de la aplicación.
   */
  function _build() {
    return Object.freeze({

      // ── Metadatos de la app ──────────────────────────────────────────────
      APP_NAME    : 'Sistema de Control de PCs',
      APP_VERSION : '1.0.0',
      AUTHOR      : 'IT Dept.',

      // ── Nombres de las hojas ─────────────────────────────────────────────
      sheets: Object.freeze({
        PCS         : 'PCs',
        HISTORIAL   : 'Historial',
        TIPOS_CAMBIO: 'Tipos_Cambio',
        USUARIOS    : 'Usuarios',
        CONFIG      : 'Config',
        CACHE       : '_Cache',
      }),

      // ── Índices de columnas (base-0) ─────────────────────────────────────
      cols: Object.freeze({

        /** Hoja: Historial */
        historial: Object.freeze({
          ID            : 0,   // A — UUID único del registro
          FECHA_REGISTRO: 1,   // B — Timestamp de creación (automático)
          FECHA_EVENTO  : 2,   // C — Fecha real del evento
          PC_ID         : 3,   // D — Referencia a PCs.PC_ID
          PC_NOMBRE     : 4,   // E — Nombre del equipo
          USUARIO_PC    : 5,   // F — Usuario asignado al equipo
          AREA          : 6,   // G — Área / Departamento
          TIPO_CAMBIO   : 7,   // H — HW / SW / Mantenimiento / Incidencia / Otro
          SUBTIPO       : 8,   // I — Especificación del tipo
          DESCRIPCION   : 9,   // J — Detalle completo del cambio
          RESPONSABLE   : 10,  // K — Técnico responsable
          ESTADO        : 11,  // L — Pendiente / Completado / Anulado
          PRIORIDAD     : 12,  // M — Alta / Media / Baja
          NOTAS         : 13,  // N — Observaciones adicionales
          MODIFICADO_POR: 14,  // O — Email del último editor
          MODIFICADO_EN : 15,  // P — Timestamp de última modificación
          ACTIVO        : 16,  // Q — Soft delete (TRUE/FALSE)
        }),

        /** Hoja: PCs */
        pcs: Object.freeze({
          PC_ID          : 0,  // A
          NOMBRE_EQUIPO  : 1,  // B
          TIPO           : 2,  // C — Desktop / Laptop / Servidor
          MARCA          : 3,  // D
          MODELO         : 4,  // E
          SERIAL         : 5,  // F
          IP             : 6,  // G
          SO             : 7,  // H — Sistema Operativo
          USUARIO_ASIGNADO: 8, // I
          AREA           : 9,  // J
          ESTADO         : 10, // K — Activo / Baja / Mantenimiento
          FECHA_ALTA     : 11, // L
          NOTAS          : 12, // M
        }),

        /** Hoja: Usuarios */
        usuarios: Object.freeze({
          EMAIL   : 0,  // A
          NOMBRE  : 1,  // B
          ROL     : 2,  // C — Admin / Técnico / Viewer
          AREA    : 3,  // D
          ACTIVO  : 4,  // E
        }),

        /** Hoja: Tipos_Cambio */
        tiposCambio: Object.freeze({
          TIPO    : 0,  // A — Categoría principal
          SUBTIPO : 1,  // B — Subcategoría
          ICONO   : 2,  // C — Emoji representativo
          ACTIVO  : 3,  // D
        }),
      }),

      // ── Encabezados de hojas (para setup inicial) ────────────────────────
      headers: Object.freeze({
        historial: [
          'ID', 'Fecha_Registro', 'Fecha_Evento', 'PC_ID', 'PC_Nombre',
          'Usuario_PC', 'Area', 'Tipo_Cambio', 'Subtipo', 'Descripcion',
          'Responsable', 'Estado', 'Prioridad', 'Notas',
          'Modificado_Por', 'Modificado_En', 'Activo',
        ],
        pcs: [
          'PC_ID', 'Nombre_Equipo', 'Tipo', 'Marca', 'Modelo', 'Serial',
          'IP', 'SO', 'Usuario_Asignado', 'Area', 'Estado', 'Fecha_Alta', 'Notas',
        ],
        usuarios: ['Email', 'Nombre', 'Rol', 'Area', 'Activo'],
        tiposCambio: ['Tipo', 'Subtipo', 'Icono', 'Activo'],
        config: ['Clave', 'Valor', 'Descripcion'],
      }),

      // ── Valores de dominio (catálogos) ───────────────────────────────────
      domain: Object.freeze({
        TIPOS_CAMBIO: ['Hardware', 'Software', 'Mantenimiento', 'Incidencia', 'Otro'],
        ESTADOS_EVENTO: ['Pendiente', 'En Progreso', 'Completado', 'Anulado'],
        PRIORIDADES  : ['Alta', 'Media', 'Baja'],
        ESTADOS_PC   : ['Activo', 'Baja', 'Mantenimiento'],
        TIPOS_PC     : ['Desktop', 'Laptop', 'Servidor', 'Workstation', 'Otro'],
        ROLES_USUARIO: ['Admin', 'Técnico', 'Viewer'],
      }),

      // ── UI ───────────────────────────────────────────────────────────────
      ui: Object.freeze({
        SIDEBAR_TITLE : 'Control de PCs',
        SIDEBAR_WIDTH : 380,   // px
        DIALOG_WIDTH  : 540,
        DIALOG_HEIGHT : 640,
        FILTER_WIDTH  : 480,
        FILTER_HEIGHT : 520,
        PAGE_SIZE     : 50,    // registros por página en el sidebar
      }),

      // ── Colores de estado (para formato condicional via script) ──────────
      colors: Object.freeze({
        ALTA     : '#f28b82',  // rojo suave
        MEDIA    : '#fbbc04',  // amarillo
        BAJA     : '#81c995',  // verde
        COMPLETADO: '#34a853',
        PENDIENTE : '#fbbc04',
        EN_PROGRESO: '#4285f4',
        ANULADO   : '#9e9e9e',
        HEADER_BG : '#1a73e8',
        HEADER_FG : '#ffffff',
      }),

    }); // fin Object.freeze
  }

  // Interfaz pública del Singleton
  return {
    /**
     * Devuelve la instancia única de configuración.
     * @returns {Object}
     */
    getInstance() {
      if (!_instance) _instance = _build();
      return _instance;
    },

    /**
     * Fuerza la reconstrucción (útil en testing).
     */
    reset() {
      _instance = null;
    },
  };
})();


// =============================================================================
// ACCESO RÁPIDO — alias convenientes a nivel de módulo
// =============================================================================

/**
 * Shorthand global para obtener la configuración.
 * @returns {Object}
 */
function getConfig() {
  return Config.getInstance();
}
