const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const {NodeSSH} = require('node-ssh');
const ssh = new NodeSSH();
ssh.connect({
  host: process.env.SSH_HOST || '10.1.80.29',
  username: process.env.SSH_USER || 'administrador',
  password: process.env.SSH_PASSWORD
}).then(async () => {
  const r = await ssh.execCommand('journalctl -u app-gestion-pcs -n 50 --no-pager');
  console.log(r.stdout);
  ssh.dispose();
});
