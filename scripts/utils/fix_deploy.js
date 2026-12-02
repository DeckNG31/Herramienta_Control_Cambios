const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();
const SSH_PASSWORD = process.env.SSH_PASSWORD;

async function fixAndRestart() {
  try {
    console.log('Conectando a la VM...');
    await ssh.connect({
      host: process.env.SSH_HOST || '10.1.80.29',
      username: process.env.SSH_USER || 'administrador',
      password: SSH_PASSWORD
    });
    console.log('✅ Conectado.');

    const remoteDir = '/home/administrador/APP-Gestion_PCs';

    console.log('Arreglando permisos de node_modules...');
    let r = await ssh.execCommand(
      `echo "${SSH_PASSWORD}" | sudo -S chown -R administrador:administrador ` + remoteDir,
      { options: { pty: true } }
    );
    console.log('chown:', r.stdout || 'OK');

    console.log('Ejecutando npm install...');
    r = await ssh.execCommand('npm install', { cwd: remoteDir });
    console.log('npm stdout:', r.stdout.slice(-200));
    if (r.stderr) console.log('npm stderr:', r.stderr.slice(-300));

    console.log('Reiniciando app con PM2...');
    r = await ssh.execCommand('pm2 restart app-gestion-pcs', { cwd: remoteDir });
    console.log('pm2:', r.stdout || r.stderr);

    console.log('✅ ¡Deploy completado! Verificar en http://10.1.80.29:3000');
  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    ssh.dispose();
  }
}

fixAndRestart();
