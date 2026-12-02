const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function createWikiTable() {
  try {
    console.log('Conectando a la VM...');
    await ssh.connect({
      host: process.env.SSH_HOST || '10.1.80.29',
      username: process.env.SSH_USER || 'administrador',
      password: process.env.SSH_PASSWORD
    });
    console.log('✅ Conexión SSH establecida.');

    const sql = `
      CREATE TABLE IF NOT EXISTS wiki_entries (
        id VARCHAR(50) PRIMARY KEY,
        titulo VARCHAR(255) NOT NULL,
        categoria VARCHAR(50) NOT NULL,
        contenido TEXT NOT NULL,
        enlaces TEXT,
        fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
        fecha_actualizacion DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        activo BOOLEAN DEFAULT 1
      );
    `;

    console.log('Creando tabla wiki_entries...');
    const dbUser = process.env.DB_USER || 'app_user';
    const dbPass = process.env.DB_PASSWORD;
    const dbName = process.env.DB_NAME || 'gestion_pcs_db';
    const result = await ssh.execCommand(`mysql -u ${dbUser} -p${dbPass} ${dbName} -e "${sql.replace(/\n/g, ' ')}"`);
    if (result.code !== 0) {
      console.error('Error al crear tabla:', result.stderr);
    } else {
      console.log('✅ Tabla wiki_entries creada correctamente en la VM.');
    }
  } catch (err) {
    console.error('❌ Error:', err);
  } finally {
    ssh.dispose();
  }
}

createWikiTable();
