const dotenv = require('dotenv');
dotenv.config({path: '/home/administrador/APP-Gestion_PCs_React/.env'});
const fetch = require('node-fetch');
const GLPI_URL = process.env.GLPI_URL || 'http://10.1.80.9/glpi/apirest.php';

async function run() {
  const init = await fetch(GLPI_URL + '/initSession', { headers: { 'App-Token': process.env.GLPI_APP_TOKEN, 'Authorization': 'user_token ' + process.env.GLPI_USER_TOKEN } });
  const session = (await init.json()).session_token;
  
  // Fetch all Cartridges (up to 5000)
  const resUnits = await fetch(`${GLPI_URL}/Cartridge?range=0-5000`, {
      method: 'GET',
      headers: { 'Session-Token': session, 'App-Token': process.env.GLPI_APP_TOKEN }
  });
  const units = await resUnits.json();

  // Fetch CartridgeItems to map names
  const resItems = await fetch(`${GLPI_URL}/CartridgeItem?range=0-500`, {
    method: 'GET',
    headers: { 'Session-Token': session, 'App-Token': process.env.GLPI_APP_TOKEN }
  });
  const items = await resItems.json();
  const itemNameMap = {};
  items.forEach(i => itemNameMap[i.id] = i.name);

  // Filter for Santa Fe (entities_id = 0) and Year 2025
  const consumed2025 = units.filter(c => {
      if (c.entities_id !== 0) return false;
      // Consider consumed if date_out is in 2025, or date_use is in 2025
      const usedIn2025 = c.date_use && c.date_use.startsWith('2025');
      const outIn2025 = c.date_out && c.date_out.startsWith('2025');
      return usedIn2025 || outIn2025;
  });

  const countByName = {};
  consumed2025.forEach(c => {
      const name = itemNameMap[c.cartridgeitems_id] || `ID ${c.cartridgeitems_id}`;
      countByName[name] = (countByName[name] || 0) + 1;
  });

  console.log(`Total tóners consumidos/usados en Santa Fe durante 2025: ${consumed2025.length}`);
  console.log('Desglose por modelo:');
  Object.entries(countByName).sort((a,b) => b[1] - a[1]).forEach(([name, count]) => {
      console.log(`- ${name}: ${count}`);
  });

}
run().catch(console.error);
