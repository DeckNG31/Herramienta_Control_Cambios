const dotenv = require('dotenv');
dotenv.config({path: '/home/administrador/APP-Gestion_PCs_React/.env'});
const glpi = require('/home/administrador/APP-Gestion_PCs_React/src/glpi_service.js');
glpi.getToners().then(data => console.log(JSON.stringify(data.slice(0,2), null, 2))).catch(err => console.error(err));
