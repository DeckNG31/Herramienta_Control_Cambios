/**
 * @file 05_UI.gs
 * @description Manejo de menús, sidebar y diálogos — Capa de presentación server-side.
 *              Crea el menú personalizado, abre el sidebar principal y
 *              gestiona los diálogos de alta y configuración.
 */

// =============================================================================
// TRIGGERS DE APERTURA
// =============================================================================

/**
 * Trigger automático: se ejecuta cuando el spreadsheet se abre.
 * Instala el menú personalizado en la barra de menús de Google Sheets.
 */
function onOpen(e) {
  const cfg = Config.getInstance();
  const ui  = SpreadsheetApp.getUi();

  ui.createMenu(`🖥️ ${cfg.APP_NAME}`)
    .addItem('📋 Abrir Panel de Control', 'mostrarSidebar')
    .addSeparator()
    .addSubMenu(
      ui.createMenu('➕ Nuevo Registro')
        .addItem('📝 Nuevo Cambio / Evento',   'mostrarFormularioNuevo')
        .addItem('🖥️ Registrar Nuevo PC',       'mostrarFormularioNuevoPC')
    )
    .addSubMenu(
      ui.createMenu('📊 Reportes')
        .addItem('📤 Exportar Historial Completo', 'exportarHistorialCompleto')
        .addItem('📈 Ver Estadísticas',            'mostrarEstadisticas')
    )
    .addSeparator()
    .addItem('⚙️ Inicializar / Configurar Sistema', 'ejecutarSetup')
    .addItem('❓ Acerca de',                         'mostrarAcercaDe')
    .addToUi();
}


// =============================================================================
// SIDEBAR PRINCIPAL
// =============================================================================

/**
 * Abre el sidebar principal de la aplicación.
 */
function mostrarSidebar() {
  _verificarSetup();
  const cfg      = Config.getInstance();
  const template = HtmlService.createTemplateFromFile('index');
  const html     = template.evaluate()
    .setTitle(cfg.ui.SIDEBAR_TITLE)
    .setWidth(cfg.ui.SIDEBAR_WIDTH);

  SpreadsheetApp.getUi().showSidebar(html);
}


// =============================================================================
// DIÁLOGOS
// =============================================================================

/**
 * Abre el formulario para crear un nuevo registro de historial.
 * @param {string} [pcId] - PC pre-seleccionado (opcional)
 */
function mostrarFormularioNuevo(pcId) {
  _verificarSetup();
  const cfg      = Config.getInstance();
  const template = HtmlService.createTemplateFromFile('dialog_form');
  template.mode   = 'nuevo';
  template.pcId   = pcId || '';
  template.editId = '';

  const html = template.evaluate()
    .setWidth(cfg.ui.DIALOG_WIDTH)
    .setHeight(cfg.ui.DIALOG_HEIGHT);

  SpreadsheetApp.getUi().showModalDialog(html, '➕ Nuevo Registro de Cambio');
}

/**
 * Abre el formulario en modo edición cargando los datos del registro.
 * @param {string} id - UUID del registro a editar
 */
function mostrarFormularioEdicion(id) {
  const cfg      = Config.getInstance();
  const template = HtmlService.createTemplateFromFile('dialog_form');
  template.mode   = 'edicion';
  template.editId = id || '';
  template.pcId   = '';

  const html = template.evaluate()
    .setWidth(cfg.ui.DIALOG_WIDTH)
    .setHeight(cfg.ui.DIALOG_HEIGHT);

  SpreadsheetApp.getUi().showModalDialog(html, '✏️ Editar Registro');
}

/**
 * Abre el formulario para registrar un nuevo PC.
 */
function mostrarFormularioNuevoPC() {
  _verificarSetup();
  const cfg      = Config.getInstance();
  const template = HtmlService.createTemplateFromFile('dialog_pc');
  template.mode   = 'nuevo';
  template.pcId   = '';

  const html = template.evaluate()
    .setWidth(cfg.ui.DIALOG_WIDTH)
    .setHeight(cfg.ui.DIALOG_HEIGHT);

  SpreadsheetApp.getUi().showModalDialog(html, '🖥️ Registrar Nuevo PC');
}

/**
 * Muestra estadísticas en un diálogo.
 */
function mostrarEstadisticas() {
  _verificarSetup();
  const stats    = HistorialService.getEstadisticas();
  const cfg      = Config.getInstance();
  const template = HtmlService.createTemplateFromFile('dialog_stats');
  template.stats  = JSON.stringify(stats);

  const html = template.evaluate()
    .setWidth(500)
    .setHeight(500);

  SpreadsheetApp.getUi().showModalDialog(html, '📊 Estadísticas del Sistema');
}


// =============================================================================
// ACCIONES DE MENÚ
// =============================================================================

/**
 * Ejecuta el setup/inicialización del sistema desde el menú.
 */
function ejecutarSetup() {
  const ui = SpreadsheetApp.getUi();

  const resp = ui.alert(
    '⚙️ Inicializar Sistema',
    '¿Deseas inicializar el sistema?\n\nSe crearán las hojas necesarias. Las hojas existentes NO serán modificadas.',
    ui.ButtonSet.YES_NO
  );

  if (resp !== ui.Button.YES) return;

  const msg = SetupService.inicializar();
  ui.alert('✅ Inicialización Completada', msg, ui.ButtonSet.OK);
}

/**
 * Exporta el historial completo a una nueva hoja desde el menú.
 */
function exportarHistorialCompleto() {
  const result = ReporteService.exportarAHoja({});
  const ui     = SpreadsheetApp.getUi();

  if (result.success) {
    ui.alert('✅ Exportación Exitosa', result.message, ui.ButtonSet.OK);
  } else {
    ui.alert('⚠️ Sin datos', result.message, ui.ButtonSet.OK);
  }
}

/**
 * Muestra información sobre la aplicación.
 */
function mostrarAcercaDe() {
  const cfg = Config.getInstance();
  SpreadsheetApp.getUi().alert(
    `ℹ️ Acerca de ${cfg.APP_NAME}`,
    `Versión: ${cfg.APP_VERSION}\n` +
    `Desarrollado con Google Apps Script\n` +
    `Patrones: Repository, Service Layer, Factory, Singleton\n\n` +
    `Funcionalidades:\n` +
    `• Control y seguimiento de PCs\n` +
    `• Registro de cambios HW/SW/Mantenimiento\n` +
    `• Filtrado avanzado y paginación\n` +
    `• Soft delete y auditoría de cambios\n` +
    `• Exportación a hojas de reporte`,
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}


// =============================================================================
// INCLUDE — para reutilizar snippets HTML
// =============================================================================

/**
 * Permite incluir archivos HTML parciales dentro de templates.
 * Uso en HTML: <?!= include('_styles') ?>
 * @param {string} filename
 * @returns {string} Contenido HTML del archivo.
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}


// =============================================================================
// HELPERS INTERNOS
// =============================================================================

function _verificarSetup() {
  if (!SetupService.estaInicializado()) {
    const msg = SetupService.inicializar();
    Logger.log(`[UI] Setup automático ejecutado:\n${msg}`);
  }
}
