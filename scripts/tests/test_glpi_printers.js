const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const GLPI_URL = process.env.GLPI_URL || 'http://10.1.80.9/glpi/apirest.php';
const GLPI_APP_TOKEN = process.env.GLPI_APP_TOKEN;
const GLPI_USER_TOKEN = process.env.GLPI_USER_TOKEN;

async function test() {
    const sessionRes = await fetch(`${GLPI_URL}/initSession`, {
        headers: {
            'App-Token': GLPI_APP_TOKEN,
            'Authorization': `user_token ${GLPI_USER_TOKEN}`
        }
    });
    const sessionData = await sessionRes.json();
    const token = sessionData.session_token;

    const res = await fetch(`${GLPI_URL}/Printer?expand_dps=true&range=0-1`, {
        headers: { 'Session-Token': token, 'App-Token': GLPI_APP_TOKEN }
    });
    const printers = await res.json();
    console.log(JSON.stringify(printers, null, 2));
}
test();
