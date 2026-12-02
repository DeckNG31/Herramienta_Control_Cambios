const dotenv = require('dotenv');
dotenv.config({path: '/home/administrador/APP-Gestion_PCs_React/.env'});
const GLPI_URL = process.env.GLPI_URL || 'http://10.1.80.9/glpi/apirest.php';

async function run() {
  const fetch = require('node-fetch');
  const init = await fetch(GLPI_URL + '/initSession', { headers: { 'App-Token': process.env.GLPI_APP_TOKEN, 'Authorization': 'user_token ' + process.env.GLPI_USER_TOKEN } });
  const session = (await init.json()).session_token;
  
  const units = await fetch(GLPI_URL + '/Cartridge?range=0-5', { headers: { 'Session-Token': session, 'App-Token': process.env.GLPI_APP_TOKEN } });
  console.log('Cartridge:', await units.json());
  
  const entities = await fetch(GLPI_URL + '/Entity?range=0-10', { headers: { 'Session-Token': session, 'App-Token': process.env.GLPI_APP_TOKEN } });
  console.log('Entities:', (await entities.json()).map(e => ({id: e.id, name: e.name})));
}
run().catch(console.error);
