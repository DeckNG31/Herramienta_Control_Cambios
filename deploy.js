require('dotenv').config();
const { NodeSSH } = require('node-ssh');
const path = require('path');
const fs = require('fs');

const SSH_HOST = process.env.SSH_HOST || '10.1.80.29';
const SSH_USER = process.env.SSH_USER || 'administrador';
const SSH_PASSWORD = process.env.SSH_PASSWORD;
if (!SSH_PASSWORD) throw new Error('Falta SSH_PASSWORD en .env');

const ssh = new NodeSSH();

async function deploy() {
  const localDir = __dirname;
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

    console.log('Subiendo archivos (esto puede tardar unos segundos)...');
    
    // Lista de archivos/carpetas a ignorar
    const ignoreList = ['node_modules', '.git', 'deploy.js', 'deploy_offline.js', '.env.local', 'docs', 'legacy', 'scripts', 'deploy.zip'];
    
    const filesToUpload = fs.readdirSync(localDir).filter(f => !ignoreList.includes(f));
    
    for (const item of filesToUpload) {
      const localPath = path.join(localDir, item);
      const remotePath = `${remoteDir}/${item}`;
      
      if (fs.statSync(localPath).isDirectory()) {
        console.log(`  Subiendo carpeta: ${item}`);
        await ssh.putDirectory(localPath, remotePath, {
          recursive: true,
          concurrency: 5,
          tick: (localPath, remotePath, error) => {
            if (error) console.error(`Error copiando ${localPath}:`, error);
          }
        });
      } else {
        console.log(`  Subiendo archivo: ${item}`);
        await ssh.putFile(localPath, remotePath);
      }
    }
    
    console.log('✅ Todos los archivos subidos exitosamente.');

    console.log('Verificando si Node.js está instalado en la VM...');
    let nodeCheck = await ssh.execCommand('node -v');
    if (nodeCheck.code !== 0) {
      console.log('⚠️ Node.js no encontrado. Instalando Node.js...');
      await ssh.execCommand('curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -S bash -', { options: { pty: true } });
      await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S apt-get install -y nodejs`, { options: { pty: true } });
      console.log('✅ Node.js instalado.');
    } else {
      console.log(`✅ Node.js ya instalado: ${nodeCheck.stdout}`);
    }

    console.log('Instalando dependencias (npm install)...');
    const npmInstall = await ssh.execCommand('npm install', { cwd: remoteDir });
    if (npmInstall.code !== 0) console.error(npmInstall.stderr);

    console.log('Verificando PM2...');
    let pm2Check = await ssh.execCommand('pm2 -v');
    if (pm2Check.code !== 0) {
      console.log('Instalando PM2 globalmente...');
      await ssh.execCommand(`echo "${SSH_PASSWORD}" | sudo -S npm install -g pm2`, { options: { pty: true } });
    }

    console.log('Iniciando aplicación con PM2...');
    await ssh.execCommand('pm2 stop app-gestion-pcs || true', { cwd: remoteDir });
    await ssh.execCommand('pm2 start index.js --name app-gestion-pcs', { cwd: remoteDir });
    await ssh.execCommand('pm2 save', { cwd: remoteDir });
    
    console.log('✅ ¡DESPLIEGUE COMPLETADO!');
    console.log('La aplicación ya está corriendo en la Máquina Virtual.');
    console.log('Verifícalo entrando a http://10.1.80.29:3000');

  } catch (err) {
    console.error('❌ Error durante el despliegue:', err);
  } finally {
    ssh.dispose();
  }
}

deploy();
