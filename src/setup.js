const pool = require('./db');

async function setupDatabase() {
  try {
    console.log("Creando tablas si no existen...");

    await pool.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        email VARCHAR(255) PRIMARY KEY,
        nombre VARCHAR(255) NOT NULL,
        rol VARCHAR(50) DEFAULT 'Viewer',
        area VARCHAR(100),
        activo BOOLEAN DEFAULT true
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS tipos_cambio (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tipo VARCHAR(100) NOT NULL,
        subtipo VARCHAR(100) NOT NULL,
        icono VARCHAR(10),
        activo BOOLEAN DEFAULT true
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS pcs (
        pc_id VARCHAR(100) PRIMARY KEY,
        nombre_equipo VARCHAR(100) NOT NULL,
        tipo VARCHAR(50),
        marca VARCHAR(100),
        modelo VARCHAR(100),
        serial VARCHAR(100),
        ip VARCHAR(50),
        so VARCHAR(100),
        usuario_asignado VARCHAR(255),
        area VARCHAR(100),
        estado VARCHAR(50) DEFAULT 'Activo',
        fecha_alta DATE,
        notas TEXT
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS impresoras (
        printer_id VARCHAR(100) PRIMARY KEY,
        nombre VARCHAR(150) NOT NULL,
        tipo VARCHAR(50) DEFAULT 'Láser',
        marca VARCHAR(100),
        modelo VARCHAR(100),
        serial VARCHAR(100),
        ip VARCHAR(50),
        ubicacion VARCHAR(150),
        usuario_asignado VARCHAR(255),
        estado VARCHAR(50) DEFAULT 'Activa',
        fecha_alta DATE,
        notas TEXT,
        glpi_id INT DEFAULT NULL
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS historial (
        id VARCHAR(100) PRIMARY KEY,
        fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP,
        fecha_evento DATETIME,
        pc_id VARCHAR(100),
        pc_nombre VARCHAR(100),
        usuario_pc VARCHAR(255),
        area VARCHAR(100),
        tipo_cambio VARCHAR(100),
        subtipo VARCHAR(100),
        descripcion TEXT,
        responsable VARCHAR(255),
        estado VARCHAR(50) DEFAULT 'Pendiente',
        prioridad VARCHAR(50) DEFAULT 'Media',
        notas TEXT,
        modificado_por VARCHAR(255),
        modificado_en DATETIME,
        activo BOOLEAN DEFAULT true,
        FOREIGN KEY (pc_id) REFERENCES pcs(pc_id) ON DELETE SET NULL
      );
    `);

    console.log("Tablas creadas con éxito.");
    
    // Insertar datos por defecto en tipos_cambio si está vacío
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM tipos_cambio');
    if (rows[0].count === 0) {
      console.log("Insertando tipos de cambio por defecto...");
      const defaultTipos = [
        ['Hardware', 'RAM', '🖥️'],
        ['Hardware', 'Disco', '💾'],
        ['Hardware', 'Fuente', '⚡'],
        ['Hardware', 'Otro', '🔧'],
        ['Software', 'Windows', '🪟'],
        ['Software', 'Antivirus', '🛡️'],
        ['Software', 'Aplicación', '📦'],
        ['Software', 'Otro', '💿'],
        ['Mantenimiento', 'Limpieza', '🧹'],
        ['Mantenimiento', 'Diagnóstico', '🔍'],
        ['Incidencia', 'Error', '🚨'],
        ['Incidencia', 'Falla', '⚠️'],
        ['Otro', 'General', '📝']
      ];
      await pool.query('INSERT INTO tipos_cambio (tipo, subtipo, icono) VALUES ?', [defaultTipos]);
      console.log("Tipos insertados.");
    }

  } catch (error) {
    console.error("Error configurando base de datos:", error);
  } finally {
    process.exit(0);
  }
}

setupDatabase();
