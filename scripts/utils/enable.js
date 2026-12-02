const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const {NodeSSH} = require('node-ssh');
const ssh = new NodeSSH();
const SSH_PASSWORD = process.env.SSH_PASSWORD;
ssh.connect({
  host: process.env.SSH_HOST || '10.1.80.29',
  username: process.env.SSH_USER || 'administrador',
  password: SSH_PASSWORD
}).then(async () => {
  await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S systemctl enable app-gestion-pcs`);
  await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S systemctl start app-gestion-pcs`);
  ssh.dispose();
});
