const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { NodeSSH } = require('node-ssh');
const fs = require('fs');

const SSH_PASSWORD = process.env.SSH_PASSWORD;

const ssh = new NodeSSH();

async function fix() {
  try {
    await ssh.connect({
      host: process.env.SSH_HOST || '10.1.80.29',
      username: process.env.SSH_USER || 'administrador',
      password: SSH_PASSWORD
    });
    console.log('SSH OK');
    
    const serviceContent = `[Unit]
Description=APP Gestion PCs
After=network.target

[Service]
ExecStart=/usr/bin/node /home/administrador/APP-Gestion_PCs/index.js
WorkingDirectory=/home/administrador/APP-Gestion_PCs
Restart=always
User=administrador
Environment=PATH=/usr/bin:/usr/local/bin
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
`;
    fs.writeFileSync('service.tmp', serviceContent);
    await ssh.putFile('service.tmp', '/tmp/app-gestion-pcs.service');
    await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S mv /tmp/app-gestion-pcs.service /etc/systemd/system/`, { options: { pty: true } });
    await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S systemctl daemon-reload`, { options: { pty: true } });
    await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S systemctl start app-gestion-pcs`, { options: { pty: true } });
    
    const status = await ssh.execCommand('systemctl status app-gestion-pcs');
    console.log(status.stdout);
    
    ssh.dispose();
    fs.unlinkSync('service.tmp');
  } catch (e) {
    console.error('ERROR', e);
  }
}

fix();
