const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const {NodeSSH} = require('node-ssh');
const ssh = new NodeSSH();
const SSH_PASSWORD = process.env.SSH_PASSWORD;

async function run() {
  await ssh.connect({
    host: process.env.SSH_HOST || '10.1.80.29',
    username: process.env.SSH_USER || 'administrador',
    password: SSH_PASSWORD
  });
  
  console.log('Deteniendo SystemD...');
  await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S systemctl stop app-gestion-pcs`);
  await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S systemctl disable app-gestion-pcs`);
  
  console.log('Iniciando con PM2...');
  const res = await ssh.execCommand('pm2 start index.js --name "gestion-pcs"', { cwd: '/home/administrador/APP-Gestion_PCs' });
  console.log(res.stdout);
  if(res.stderr) console.error(res.stderr);
  
  console.log('Guardando PM2 para inicio automático...');
  const res2 = await ssh.execCommand('pm2 save');
  console.log(res2.stdout);
  
  const res3 = await ssh.execCommand('pm2 startup ubuntu -u administrador --hp /home/administrador');
  if(res3.stdout.includes('sudo env PATH')) {
    const cmd = res3.stdout.match(/sudo env PATH.*/)[0];
    await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S ${cmd.replace('sudo ', '')}`);
    await ssh.execCommand('pm2 save');
  }

  ssh.dispose();
}
run();
