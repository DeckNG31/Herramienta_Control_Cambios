/**
 * @file 07_WebApp.gs
 * @description Punto de entrada de la Web App standalone.
 *
 * DESPLIEGUE (en Apps Script → Implementar → Nueva implementación):
 *   - Tipo             : Aplicación web
 *   - Ejecutar como    : Yo (el propietario del script)
 *   - Quién tiene acceso: Solo yo  ← restringe al email del propietario
 *
 * Si el equipo de soporte son varios, cambiar a:
 *   "Cualquier usuario que haya iniciado sesión con Google"
 *   y compartir la URL solo internamente.
 *
 * URL resultante:
 *   https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec
 */

// =============================================================================
// WEB APP ENTRY POINT
// =============================================================================

function doGet(e) {
  // Asegurar que el sistema está inicializado antes de servir la UI
  if (!SetupService.estaInicializado()) {
    SetupService.inicializar();
  }

  return HtmlService
    .createTemplateFromFile('webapp')
    .evaluate()
    .setTitle('Control de PCs — IT')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}


// =============================================================================
// CONTROLLER ESPECÍFICO DE LA WEB APP
// =============================================================================

/**
 * Devuelve información del usuario activo (email y nombre).
 * Usado por la SPA para mostrar en el panel de usuario.
 * @returns {{success: boolean, data: {email, name, avatar}}}
 */
function ctrl_getUserInfo() {
  return _safe(() => {
    const email  = Session.getActiveUser().getEmail() || 'soporte@it';
    const name   = email.split('@')[0].replace(/[._]/g, ' ')
                        .replace(/\b\w/g, c => c.toUpperCase());
    const avatar = name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
    return _ok({ email, name, avatar });
  });
}
