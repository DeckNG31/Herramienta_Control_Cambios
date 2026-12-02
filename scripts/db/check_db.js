const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();
const dbUser = process.env.DB_USER || 'app_user';
const dbPass = process.env.DB_PASSWORD;
const dbName = process.env.DB_NAME || 'gestion_pcs_db';

ssh.connect({
  host: process.env.SSH_HOST || '10.1.80.29',
  username: process.env.SSH_USER || 'administrador',
  password: process.env.SSH_PASSWORD
})
.then(() => ssh.execCommand(`mysql -u ${dbUser} -p${dbPass} ${dbName} -e "SHOW CREATE TABLE wiki_entries;"`))
.then(r => console.log(r.stdout))
.catch(console.error)
.finally(() => ssh.dispose());
