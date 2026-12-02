const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function checkLogs() {
  try {
    await ssh.connect({
      host: process.env.SSH_HOST || '10.1.80.29',
      username: process.env.SSH_USER || 'administrador',
      password: process.env.SSH_PASSWORD
    });

    console.log('--- pm2 logs ---');
    const pm2Logs = await ssh.execCommand('pm2 logs app-gestion-pcs --lines 50 --nostream');
    console.log(pm2Logs.stdout);
    if (pm2Logs.stderr) console.error(pm2Logs.stderr);

    console.log('\n--- pm2 status ---');
    const pm2Status = await ssh.execCommand('pm2 status');
    console.log(pm2Status.stdout);

  } catch (err) {
    console.error('Error:', err);
  } finally {
    ssh.dispose();
  }
}

checkLogs();
