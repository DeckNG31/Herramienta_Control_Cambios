const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function update() {
  try {
    await ssh.connect({
      host: process.env.SSH_HOST || '10.1.80.29',
      username: process.env.SSH_USER || 'administrador',
      password: process.env.SSH_PASSWORD
    });
    console.log('Subiendo archivos...');
    await ssh.putFile(path.join(__dirname, 'public/index.html'), '/home/administrador/APP-Gestion_PCs/public/index.html');
    await ssh.putFile(path.join(__dirname, 'public/webapp_scripts.js'), '/home/administrador/APP-Gestion_PCs/public/webapp_scripts.js');
    await ssh.putFile(path.join(__dirname, 'public/sweetalert2.min.css'), '/home/administrador/APP-Gestion_PCs/public/sweetalert2.min.css');
    await ssh.putFile(path.join(__dirname, 'public/sweetalert2.min.js'), '/home/administrador/APP-Gestion_PCs/public/sweetalert2.min.js');
    console.log('Reiniciando aplicación...');
    await ssh.execCommand('pm2 restart gestion-pcs', { cwd: '/home/administrador/APP-Gestion_PCs' });
    console.log('Actualizado correctamente.');
    ssh.dispose();
  } catch(e) {
    console.error(e);
  }
}
update();
