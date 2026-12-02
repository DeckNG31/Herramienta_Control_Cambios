const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ==========================================
// RUTAS PARA PCs
// ==========================================

app.get('/api/pcs', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM pcs WHERE estado != 'Baja'");

    // Transformar keys para compatibilidad con el frontend original
    const data = rows.map(r => ({
      pcId: r.pc_id,
      nombreEquipo: r.nombre_equipo,
      tipo: r.tipo,
      marca: r.marca,
      modelo: r.modelo,
      serial: r.serial,
      ip: r.ip,
      so: r.so,
      usuarioAsignado: r.usuario_asignado,
      area: r.area,
      delegacion: r.area && r.area.includes('>') ? r.area.split('>')[0].trim() : (r.area || 'Desconocida'),
      estado: r.estado,
      fechaAlta: r.fecha_alta,
      notas: r.notas
    }));

    res.json({ success: true, data });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/pcs/dropdown', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT pc_id as pcId, CONCAT(nombre_equipo, ' — ', COALESCE(usuario_asignado, 'Sin usuario')) as label, usuario_asignado as usuario, area FROM pcs WHERE estado != 'Baja'");
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/pcs', async (req, res) => {
  try {
    let { pcId, nombreEquipo, tipo, marca, modelo, serial, ip, so, usuarioAsignado, area, notas } = req.body;

    // Si no viene pcId, autogeneramos uno con formato corto
    if (!pcId) {
      pcId = 'PC-' + Math.floor(Math.random() * 100000).toString().padStart(5, '0');
    }

    await pool.query(
      `INSERT INTO pcs (pc_id, nombre_equipo, tipo, marca, modelo, serial, ip, so, usuario_asignado, area, notas, fecha_alta) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE())`,
      [pcId, nombreEquipo, tipo, marca, modelo, serial, ip, so, usuarioAsignado, area, notas]
    );
    res.json({ success: true, data: { pcId }, message: "PC Registrado correctamente" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.put('/api/pcs/:pcId', async (req, res) => {
  try {
    const { pcId } = req.params;
    const { nombreEquipo, tipo, marca, modelo, serial, ip, so, usuarioAsignado, area, estado, notas } = req.body;
    await pool.query(
      `UPDATE pcs SET nombre_equipo=?, tipo=?, marca=?, modelo=?, serial=?, ip=?, so=?, usuario_asignado=?, area=?, estado=?, notas=? WHERE pc_id=?`,
      [nombreEquipo, tipo, marca, modelo, serial, ip, so, usuarioAsignado, area, estado, notas, pcId]
    );
    res.json({ success: true, message: "PC Actualizado correctamente" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// RUTAS PARA HISTORIAL
// ==========================================

app.get('/api/historial', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM historial WHERE activo = 1 ORDER BY fecha_evento DESC");

    // Mapear snake_case a camelCase para el frontend
    const records = rows.map(r => ({
      id: r.id, pcId: r.pc_id, pcNombre: r.pc_nombre, usuarioPc: r.usuario_pc,
      area: r.area,
      delegacion: r.area && r.area.includes('>') ? r.area.split('>')[0].trim() : (r.area || 'Desconocida'),
      tipoCambio: r.tipo_cambio, subtipo: r.subtipo,
      descripcion: r.descripcion, responsable: r.responsable,
      estado: r.estado, prioridad: r.prioridad, notas: r.notas,
      fechaEvento: r.fecha_evento, fechaRegistro: r.fecha_registro
    }));

    res.json({ success: true, data: { records, total: records.length, page: 1, totalPages: 1 } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/historial/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query("SELECT * FROM historial WHERE id = ?", [id]);
    if (!rows.length) {
      return res.status(404).json({ success: false, message: "Registro no encontrado" });
    }
    const r = rows[0];
    const data = {
      id: r.id, pcId: r.pc_id, pcNombre: r.pc_nombre, usuarioPc: r.usuario_pc,
      area: r.area,
      delegacion: r.area && r.area.includes('>') ? r.area.split('>')[0].trim() : (r.area || 'Desconocida'),
      tipoCambio: r.tipo_cambio, subtipo: r.subtipo,
      descripcion: r.descripcion, responsable: r.responsable,
      estado: r.estado, prioridad: r.prioridad, notas: r.notas,
      fechaEvento: r.fecha_evento, fechaRegistro: r.fecha_registro
    };
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/historial', async (req, res) => {
  try {
    const { pcId, tipoCambio, subtipo, descripcion, responsable, estado, prioridad, notas, fechaEvento } = req.body;
    const id = Date.now().toString(36) + Math.random().toString(36).substr(2);

    // Buscar info del PC
    const [pcRows] = await pool.query("SELECT nombre_equipo, usuario_asignado, area FROM pcs WHERE pc_id = ?", [pcId]);
    const pcNombre = pcRows[0]?.nombre_equipo || '';
    const usuarioPc = pcRows[0]?.usuario_asignado || '';
    const area = pcRows[0]?.area || '';

    await pool.query(
      `INSERT INTO historial (id, pc_id, pc_nombre, usuario_pc, area, tipo_cambio, subtipo, descripcion, responsable, estado, prioridad, notas, fecha_evento)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, pcId, pcNombre, usuarioPc, area, tipoCambio, subtipo, descripcion, responsable, estado, prioridad, notas, fechaEvento || new Date()]
    );
    res.json({ success: true, data: { id }, message: "Registro guardado correctamente" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.put('/api/historial/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { pcId, tipoCambio, subtipo, descripcion, responsable, estado, prioridad, notas, fechaEvento } = req.body;

    const [pcRows] = await pool.query("SELECT nombre_equipo, usuario_asignado, area FROM pcs WHERE pc_id = ?", [pcId]);
    const pcNombre = pcRows[0]?.nombre_equipo || '';
    const usuarioPc = pcRows[0]?.usuario_asignado || '';
    const area = pcRows[0]?.area || '';

    await pool.query(
      `UPDATE historial SET pc_id=?, pc_nombre=?, usuario_pc=?, area=?, tipo_cambio=?, subtipo=?, descripcion=?, responsable=?, estado=?, prioridad=?, notas=?, fecha_evento=? WHERE id=?`,
      [pcId, pcNombre, usuarioPc, area, tipoCambio, subtipo, descripcion, responsable, estado, prioridad, notas, fechaEvento, id]
    );
    res.json({ success: true, message: "Registro actualizado correctamente" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.delete('/api/historial/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("UPDATE historial SET activo = 0 WHERE id = ?", [id]);
    res.json({ success: true, message: "Registro eliminado lógicamente" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// CONFIGURACIÓN E INICIALIZACIÓN
// ==========================================

app.get('/api/user', (req, res) => {
  res.json({ success: true, data: { name: 'Soporte IT', email: 'it@empresa.local', avatar: 'IT' } });
});

app.get('/api/estadisticas', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM historial WHERE activo = 1");
    const stats = {
      total: rows.length,
      esteMes: rows.filter(h => new Date(h.fecha_evento).getMonth() === new Date().getMonth()).length,
      pendientes: rows.filter(h => h.estado === 'Pendiente').length,
      enProgreso: rows.filter(h => h.estado === 'En Progreso').length,
      completados: rows.filter(h => h.estado === 'Completado').length,
      altaPrioridad: rows.filter(h => h.prioridad === 'Alta').length,
      porTipo: rows.reduce((acc, h) => { acc[h.tipo_cambio] = (acc[h.tipo_cambio] || 0) + 1; return acc; }, {}),
      porEstado: rows.reduce((acc, h) => { acc[h.estado] = (acc[h.estado] || 0) + 1; return acc; }, {})
    };
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/historial/resumen', async (req, res) => {
  try {
    const { esteMes, estado, prioridad } = req.body || {};

    let whereClause = "WHERE h.activo = 1";
    const params = [];

    if (esteMes) {
      whereClause += " AND MONTH(h.fecha_evento) = MONTH(CURDATE()) AND YEAR(h.fecha_evento) = YEAR(CURDATE())";
    }
    if (estado) {
      whereClause += " AND h.estado = ?";
      params.push(estado);
    }
    if (prioridad) {
      whereClause += " AND h.prioridad = ?";
      params.push(prioridad);
    }

    const query = `
      SELECT 
        h.pc_id as pcId, 
        p.nombre_equipo as pcNombre, 
        p.area,
        COUNT(*) as total,
        CAST(SUM(CASE WHEN h.estado = 'Pendiente' THEN 1 ELSE 0 END) AS UNSIGNED) as pendientes,
        CAST(SUM(CASE WHEN h.estado = 'En Progreso' THEN 1 ELSE 0 END) AS UNSIGNED) as enProgreso,
        CAST(SUM(CASE WHEN h.estado = 'Completado' THEN 1 ELSE 0 END) AS UNSIGNED) as completados,
        CAST(SUM(CASE WHEN h.prioridad = 'Alta' THEN 1 ELSE 0 END) AS UNSIGNED) as altaPrioridad
      FROM historial h
      LEFT JOIN pcs p ON h.pc_id = p.pc_id
      ${whereClause}
      GROUP BY h.pc_id, p.nombre_equipo, p.area
      ORDER BY total DESC
    `;

    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// RUTAS PARA IMPRESORAS (Gestión Local)
// ==========================================

app.get('/api/impresoras', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM impresoras WHERE estado != 'Baja' ORDER BY nombre");

    const data = rows.map(r => ({
      printerId: r.printer_id,
      nombre: r.nombre,
      tipo: r.tipo,
      marca: r.marca,
      modelo: r.modelo,
      serial: r.serial,
      ip: r.ip,
      ubicacion: r.ubicacion,
      delegacion: r.ubicacion && r.ubicacion.includes('>') ? r.ubicacion.split('>')[0].trim() : (r.ubicacion || 'Desconocida'),
      usuarioAsignado: r.usuario_asignado,
      estado: r.estado,
      fechaAlta: r.fecha_alta,
      notas: r.notas,
      glpiId: r.glpi_id
    }));

    res.json({ success: true, data });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/impresoras/dropdown', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT printer_id as printerId, CONCAT(nombre, ' — ', COALESCE(modelo, 'Sin modelo')) as label, ubicacion FROM impresoras WHERE estado != 'Baja' ORDER BY nombre");
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/impresoras', async (req, res) => {
  try {
    let { printerId, nombre, tipo, marca, modelo, serial, ip, ubicacion, usuarioAsignado, notas } = req.body;

    if (!printerId) {
      printerId = 'IMP-' + Math.floor(Math.random() * 100000).toString().padStart(5, '0');
    }

    await pool.query(
      `INSERT INTO impresoras (printer_id, nombre, tipo, marca, modelo, serial, ip, ubicacion, usuario_asignado, notas, fecha_alta)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE())`,
      [printerId, nombre, tipo, marca, modelo, serial, ip, ubicacion, usuarioAsignado, notas]
    );
    res.json({ success: true, data: { printerId }, message: "Impresora registrada correctamente" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.put('/api/impresoras/:printerId', async (req, res) => {
  try {
    const { printerId } = req.params;
    const { nombre, tipo, marca, modelo, serial, ip, ubicacion, usuarioAsignado, estado, notas } = req.body;
    await pool.query(
      `UPDATE impresoras SET nombre=?, tipo=?, marca=?, modelo=?, serial=?, ip=?, ubicacion=?, usuario_asignado=?, estado=?, notas=? WHERE printer_id=?`,
      [nombre, tipo, marca, modelo, serial, ip, ubicacion, usuarioAsignado, estado, notas, printerId]
    );
    res.json({ success: true, message: "Impresora actualizada correctamente" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.delete('/api/impresoras/:printerId', async (req, res) => {
  try {
    const { printerId } = req.params;
    await pool.query("UPDATE impresoras SET estado = 'Baja' WHERE printer_id = ?", [printerId]);
    res.json({ success: true, message: "Impresora dada de baja" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// RUTAS PARA GLPI (Impresoras y Tóners)
// ==========================================
const glpiService = require('./glpi_service');

app.get('/api/glpi/printers', async (req, res) => {
  try {
    const printers = await glpiService.getPrinters();
    res.json({ success: true, data: printers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/glpi/toners', async (req, res) => {
  try {
    const toners = await glpiService.getToners();
    res.json({ success: true, data: toners });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/glpi/toners/consumo', async (req, res) => {
  try {
    const year = req.query.year || new Date().getFullYear().toString();
    const delegacion = req.query.delegacion || 'Todas';
    const data = await glpiService.getTonersConsumo(year, delegacion);
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/glpi/sync-computers', async (req, res) => {
  try {
    console.log('[GLPI Sync] Iniciando sincronización de computadoras...');
    const computers = await glpiService.getComputers();

    let imported = 0, updated = 0, errors = 0;

    for (const c of computers) {
      try {
        const pcId = `GLPI-${c.glpi_id}`;
        const [existing] = await pool.query('SELECT pc_id FROM pcs WHERE pc_id = ?', [pcId]);

        if (existing.length > 0) {
          // Update existing
          await pool.query(
            `UPDATE pcs SET nombre_equipo=?, tipo=?, marca=?, modelo=?, serial=?, ip=COALESCE(NULLIF(ip, '-'), ?), 
             so=?, area=?, estado=?, notas=? WHERE pc_id=?`,
            [c.nombre_equipo, c.tipo, c.marca, c.modelo, c.serial, c.ip,
            c.so, c.area, c.estado, c.notas, pcId]
          );
          updated++;
        } else {
          // Insert new
          await pool.query(
            `INSERT INTO pcs (pc_id, nombre_equipo, tipo, marca, modelo, serial, ip, so, usuario_asignado, area, estado, fecha_alta, notas)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [pcId, c.nombre_equipo, c.tipo, c.marca, c.modelo, c.serial, c.ip, c.so, c.usuario_asignado, c.area, c.estado, c.fecha_alta, c.notas]
          );
          imported++;
        }
      } catch (dbErr) {
        console.error(`[GLPI Sync] Error en PC GLPI-${c.glpi_id}:`, dbErr.message);
        errors++;
      }
    }

    console.log(`[GLPI Sync] Completado: ${imported} importados, ${updated} actualizados, ${errors} errores`);
    res.json({
      success: true,
      message: `Sincronización completada: ${imported} importados, ${updated} actualizados, ${errors} errores`,
      data: { imported, updated, errors, total: computers.length }
    });
  } catch (error) {
    console.error('[GLPI Sync] Error general:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// RUTAS PARA WIKI
// ==========================================

app.get('/api/wiki', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM wiki_entries WHERE activo = 1 ORDER BY fecha_actualizacion DESC");
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/wiki/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query("SELECT * FROM wiki_entries WHERE id = ? AND activo = 1", [id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: "Artículo no encontrado" });
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/wiki', async (req, res) => {
  try {
    const { titulo, categoria, contenido, enlaces } = req.body;
    const id = 'WK-' + Math.floor(Math.random() * 100000).toString().padStart(5, '0');
    
    await pool.query(
      `INSERT INTO wiki_entries (id, titulo, categoria, contenido, enlaces, fecha_creacion, fecha_actualizacion) VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
      [id, titulo, categoria, contenido, enlaces || '']
    );
    res.json({ success: true, data: { id }, message: "Artículo guardado" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.put('/api/wiki/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { titulo, categoria, contenido, enlaces } = req.body;
    await pool.query(
      `UPDATE wiki_entries SET titulo=?, categoria=?, contenido=?, enlaces=?, fecha_actualizacion=NOW() WHERE id=?`,
      [titulo, categoria, contenido, enlaces || '', id]
    );
    res.json({ success: true, message: "Artículo actualizado" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.delete('/api/wiki/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("UPDATE wiki_entries SET activo = 0 WHERE id = ?", [id]);
    res.json({ success: true, message: "Artículo eliminado" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

const path = require('path');
app.get(/.*/, (req, res) => {
  res.sendFile(path.resolve(__dirname, '../public/index.html'));
});

module.exports = app;
