require('dotenv').config();
const { NodeSSH } = require('node-ssh');
const path = require('path');
const fs = require('fs');

const SSH_HOST = process.env.SSH_HOST || '10.1.80.29';
const SSH_USER = process.env.SSH_USER || 'administrador';
const SSH_PASSWORD = process.env.SSH_PASSWORD;
if (!SSH_PASSWORD) throw new Error('Falta SSH_PASSWORD en .env');

const ssh = new NodeSSH();

async function deployReact() {
  const localDir = path.join(__dirname, 'deploy_react');
  const remoteDir = '/home/administrador/APP-Gestion_PCs_React';
  
  try {
    console.log('🚀 Desplegando Sentinel IT (React) a 10.1.80.29:3001...');
    await ssh.connect({
      host: SSH_HOST,
      username: SSH_USER,
      password: SSH_PASSWORD
    });
    console.log('✅ Conexión SSH establecida.');

    console.log(`Creando directorio ${remoteDir} si no existe...`);
    await ssh.execCommand(`mkdir -p ${remoteDir}`);

    console.log('Subiendo archivos...');
    
    const ignoreList = ['node_modules', '.git'];
    
    const filesToUpload = fs.readdirSync(localDir).filter(f => !ignoreList.includes(f));
    
    for (const item of filesToUpload) {
      const localPath = path.join(localDir, item);
      const remotePath = `${remoteDir}/${item}`;
      
      if (fs.statSync(localPath).isDirectory()) {
        console.log(`  📁 Subiendo carpeta: ${item}`);
        await ssh.putDirectory(localPath, remotePath, {
          recursive: true,
          concurrency: 5,
          tick: (localPath, remotePath, error) => {
            if (error) console.error(`Error copiando ${localPath}:`, error);
          }
        });
      } else {
        console.log(`  📄 Subiendo archivo: ${item}`);
        await ssh.putFile(localPath, remotePath);
      }
    }
    
    console.log('✅ Todos los archivos subidos exitosamente.');

    console.log('Instalando dependencias (npm install)...');
    const npmInstall = await ssh.execCommand('npm install', { cwd: remoteDir });
    if (npmInstall.stderr && npmInstall.code !== 0) console.error(npmInstall.stderr);

    console.log('Reiniciando aplicación con PM2...');
    await ssh.execCommand('pm2 stop sentinel-it-react || true', { cwd: remoteDir });
    await ssh.execCommand('pm2 delete sentinel-it-react || true', { cwd: remoteDir });
    await ssh.execCommand('pm2 start index.js --name sentinel-it-react', { cwd: remoteDir });
    await ssh.execCommand('pm2 save', { cwd: remoteDir });
    
    console.log('');
    console.log('🛡️  ✅ ¡DESPLIEGUE DE SENTINEL IT COMPLETADO!');
    console.log('   La aplicación ya está corriendo en http://10.1.80.29:3001');
    console.log('');

  } catch (err) {
    console.error('❌ Error durante el despliegue:', err);
  } finally {
    ssh.dispose();
  }
}

deployReact();
