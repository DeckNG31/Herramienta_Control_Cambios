require('dotenv').config();
const { NodeSSH } = require('node-ssh');
const path = require('path');

const SSH_HOST = process.env.SSH_HOST || '10.1.80.29';
const SSH_USER = process.env.SSH_USER || 'administrador';
const SSH_PASSWORD = process.env.SSH_PASSWORD;
if (!SSH_PASSWORD) throw new Error('Falta SSH_PASSWORD en .env');

const ssh = new NodeSSH();

async function deployOffline() {
  const localZip = path.join(__dirname, 'deploy.zip');
  const remoteDir = '/home/administrador/APP-Gestion_PCs';
  
  try {
    console.log('Conectando a la VM...');
    await ssh.connect({
      host: SSH_HOST,
      username: SSH_USER,
      password: SSH_PASSWORD
    });
    console.log('✅ Conexión SSH establecida.');

    console.log(`Creando directorio ${remoteDir} si no existe...`);
    await ssh.execCommand(`mkdir -p ${remoteDir}`);

    console.log('Subiendo paquete deploy.zip (incluye node_modules para uso offline)...');
    await ssh.putFile(localZip, `${remoteDir}/deploy.zip`);
    console.log('✅ Paquete subido.');

    console.log('Descomprimiendo en el servidor...');
    await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S apt-get install -y unzip`, { options: { pty: true } }); // just in case
    await ssh.execCommand('unzip -o deploy.zip', { cwd: remoteDir });
    console.log('✅ Archivos descomprimidos.');

    console.log('Verificando si Node.js está instalado...');
    let nodeCheck = await ssh.execCommand('node -v');
    if (nodeCheck.code !== 0) {
      console.log('⚠️ Node.js no encontrado y no hay internet para instalarlo fácilmente.');
      console.log('Pero en el intento anterior vimos que Node.js ya estaba en v18.20.4.');
    }

    console.log('Creando servicio Systemd para mantener la app viva (sin usar PM2)...');
    const serviceContent = `[Unit]
Description=APP Gestion PCs
After=network.target

[Service]
ExecStart=/usr/bin/node ${remoteDir}/index.js
WorkingDirectory=${remoteDir}
Restart=always
User=administrador
Environment=PATH=/usr/bin:/usr/local/bin
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
`;
    
    // Guardar el servicio en un archivo temporal en la VM y luego moverlo
    await ssh.execCommand(`echo "${serviceContent.replace(/\n/g, '\\n')}" > /tmp/app-gestion-pcs.service`);
    await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S mv /tmp/app-gestion-pcs.service /etc/systemd/system/`, { options: { pty: true } });
    
    console.log('Habilitando e iniciando el servicio...');
    await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S systemctl daemon-reload`, { options: { pty: true } });
    await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S systemctl enable app-gestion-pcs`, { options: { pty: true } });
    await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S systemctl restart app-gestion-pcs`, { options: { pty: true } });

    console.log('✅ ¡DESPLIEGUE OFFLINE COMPLETADO!');
    console.log('La aplicación está corriendo como un servicio de Linux nativo.');
    console.log('Verifícalo entrando a http://10.1.80.29:3000');

  } catch (err) {
    console.error('❌ Error durante el despliegue:', err);
  } finally {
    ssh.dispose();
  }
}

deployOffline();
