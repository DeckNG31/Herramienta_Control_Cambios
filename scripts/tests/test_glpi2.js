const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const GLPI_URL = process.env.GLPI_URL || 'http://10.1.80.9/glpi/apirest.php';
const GLPI_APP_TOKEN = process.env.GLPI_APP_TOKEN;
const GLPI_USER_TOKEN = process.env.GLPI_USER_TOKEN;

async function test() {
    const sessionRes = await fetch(`${GLPI_URL}/initSession`, {
        method: 'GET',
        headers: {
            'App-Token': GLPI_APP_TOKEN,
            'Authorization': `user_token ${GLPI_USER_TOKEN}`,
            'Content-Type': 'application/json'
        }
    });
    const sessionData = await sessionRes.json();
    console.log("Session:", sessionData);
    
    if(!sessionData.session_token) return;

    const res = await fetch(`${GLPI_URL}/CartridgeItem?range=0-1`, {
        method: 'GET',
        headers: {
            'Session-Token': sessionData.session_token,
            'App-Token': GLPI_APP_TOKEN,
            'Content-Type': 'application/json'
        }
    });
    const data = await res.json();
    console.log("CartridgeItem:", JSON.stringify(data, null, 2));

    const res2 = await fetch(`${GLPI_URL}/Cartridge?range=0-1`, {
        method: 'GET',
        headers: {
            'Session-Token': sessionData.session_token,
            'App-Token': GLPI_APP_TOKEN,
            'Content-Type': 'application/json'
        }
    });
    const data2 = await res2.json();
    console.log("Cartridge:", JSON.stringify(data2, null, 2));
}

test();
