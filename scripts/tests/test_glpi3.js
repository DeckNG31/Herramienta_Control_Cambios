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

    const res = await fetch(`${GLPI_URL}/Cartridge?range=0-1000`, {
        headers: { 'Session-Token': token, 'App-Token': GLPI_APP_TOKEN }
    });
    const cartridges = await res.json();
    
    // Contar por status
    const countByItem = {};
    for(const c of cartridges) {
        if(!countByItem[c.cartridgeitems_id]) countByItem[c.cartridgeitems_id] = { total: 0, new: 0, used: 0, depleted: 0 };
        countByItem[c.cartridgeitems_id].total++;
        if(!c.date_use && !c.date_out) countByItem[c.cartridgeitems_id].new++;
        else if(c.date_use && !c.date_out) countByItem[c.cartridgeitems_id].used++;
        else countByItem[c.cartridgeitems_id].depleted++;
    }
    console.log(countByItem);
}

test();
