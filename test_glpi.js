const dotenv = require('dotenv');
dotenv.config({path: '/home/administrador/APP-Gestion_PCs_React/.env'});
const GLPI_URL = process.env.GLPI_URL || 'http://10.1.80.9/glpi/apirest.php';

async function run() {
  const fetch = require('node-fetch'); // CJS require in older node versions
  const init = await fetch(GLPI_URL + '/initSession', { headers: { 'App-Token': process.env.GLPI_APP_TOKEN, 'Authorization': 'user_token ' + process.env.GLPI_USER_TOKEN } });
  const session = (await init.json()).session_token;
  
  const items = await fetch(GLPI_URL + '/CartridgeItem?range=0-1', { headers: { 'Session-Token': session, 'App-Token': process.env.GLPI_APP_TOKEN } });
  console.log('CartridgeItem:', await items.json());
  
  const entities = await fetch(GLPI_URL + '/Entity?range=0-10', { headers: { 'Session-Token': session, 'App-Token': process.env.GLPI_APP_TOKEN } });
  console.log('Entity:', await entities.json());
  
  const locs = await fetch(GLPI_URL + '/Location?range=0-2', { headers: { 'Session-Token': session, 'App-Token': process.env.GLPI_APP_TOKEN } });
  console.log('Location:', await locs.json());
}
run().catch(console.error);
