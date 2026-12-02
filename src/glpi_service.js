const dotenv = require('dotenv');
dotenv.config();

// GLPI 11 usa HTTPS con certificado auto-firmado
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const GLPI_URL = process.env.GLPI_URL || 'https://web.jubilaciones.sfnet/glpi/apirest.php';
const GLPI_APP_TOKEN = process.env.GLPI_APP_TOKEN;
const GLPI_USER_TOKEN = process.env.GLPI_USER_TOKEN;

// Helper to get session token
async function getSessionToken() {
    try {
        const response = await fetch(`${GLPI_URL}/initSession`, {
            method: 'GET',
            headers: {
                'App-Token': GLPI_APP_TOKEN,
                'Authorization': `user_token ${GLPI_USER_TOKEN}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`Error en initSession: ${response.status} ${response.statusText}`);
        }
        
        // Manejar el caso donde no devuelve JSON sino HTML (Error proxy)
        const textResponse = await response.text();
        try {
            const data = JSON.parse(textResponse);
            return data.session_token;
        } catch (err) {
            throw new Error(`GLPI devolvió una respuesta no-JSON (posible error de ruta). Respuesta: ${textResponse.substring(0, 50)}...`);
        }
    } catch (error) {
        console.error("GLPI Session Error:", error.message);
        throw error;
    }
}

// Fetch general function
async function fetchGlpiEndpoint(endpoint) {
    const sessionToken = await getSessionToken();
    if (!sessionToken) throw new Error("No se pudo obtener el session_token de GLPI");
    
    try {
        const response = await fetch(`${GLPI_URL}${endpoint}`, {
            method: 'GET',
            headers: {
                'Session-Token': sessionToken,
                'App-Token': GLPI_APP_TOKEN,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`Error en GLPI Endpoint ${endpoint}: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Matar la sesión para no dejarlas huérfanas
        fetch(`${GLPI_URL}/killSession`, {
            method: 'GET',
            headers: {
                'Session-Token': sessionToken,
                'App-Token': GLPI_APP_TOKEN
            }
        }).catch(e => console.error("Error matando sesión:", e.message));

        return data;
    } catch (error) {
        console.error(`GLPI Fetch Error (${endpoint}):`, error.message);
        throw error;
    }
}

async function getPrinters() {
    const sessionToken = await getSessionToken();
    if (!sessionToken) throw new Error("No se pudo obtener el session_token de GLPI");

    try {
        const [printersRes, modelsRes, manRes, cItemsRes, cItemModelsRes, locsRes] = await Promise.all([
            fetch(`${GLPI_URL}/Printer?range=0-200`, { headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN } }),
            fetch(`${GLPI_URL}/PrinterModel?range=0-500`, { headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN } }),
            fetch(`${GLPI_URL}/Manufacturer?range=0-500`, { headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN } }),
            fetch(`${GLPI_URL}/CartridgeItem?range=0-500`, { headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN } }),
            fetch(`${GLPI_URL}/CartridgeItem_PrinterModel?range=0-500`, { headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN } }),
            fetch(`${GLPI_URL}/Location?range=0-200`, { headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN } })
        ]);

        const printers = await printersRes.json();
        const models = await modelsRes.json();
        const manufacturers = await manRes.json();
        const cItems = await cItemsRes.json();
        const cItemModels = await cItemModelsRes.json();
        const locs = await locsRes.json();

        // Kill session
        fetch(`${GLPI_URL}/killSession`, {
            method: 'GET',
            headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN }
        }).catch(e => console.error(e.message));

        const modelMap = {};
        if (Array.isArray(models)) models.forEach(m => modelMap[m.id] = m.name);
        
        const manMap = {};
        if (Array.isArray(manufacturers)) manufacturers.forEach(m => manMap[m.id] = m.name);

        const cItemMap = {};
        if (Array.isArray(cItems)) cItems.forEach(c => cItemMap[c.id] = c.name);

        const locMap = {};
        const delegacionMap = {};
        if (Array.isArray(locs)) {
            locs.forEach(l => {
                const fullName = l.completename || l.name || '';
                locMap[l.id] = fullName;
                delegacionMap[l.id] = fullName.includes('>') ? fullName.split('>')[0].trim() : fullName;
            });
        }

        const compatibleMap = {};
        if (Array.isArray(cItemModels)) {
            cItemModels.forEach(m => {
                const pModelId = m.printermodels_id;
                const tonerName = cItemMap[m.cartridgeitems_id];
                if (tonerName) {
                    if(!compatibleMap[pModelId]) compatibleMap[pModelId] = [];
                    compatibleMap[pModelId].push(tonerName);
                }
            });
        }

        if (Array.isArray(printers)) {
            return printers.map(p => {
                p.manufacturer_name = manMap[p.manufacturers_id] || '';
                p.printermodel_name = modelMap[p.printermodels_id] || '';
                p.full_model = [p.manufacturer_name, p.printermodel_name].filter(Boolean).join(' ') || '—';
                p.compatible_toners = compatibleMap[p.printermodels_id] || [];
                p.area = locMap[p.locations_id] || 'Sin asignar';
                p.delegacion = delegacionMap[p.locations_id] || 'Desconocida';
                return p;
            });
        }
        return printers;
    } catch (error) {
        console.error(`GLPI Fetch Error:`, error.message);
        throw error;
    }
}

async function getToners() {
    const sessionToken = await getSessionToken();
    if (!sessionToken) throw new Error("No se pudo obtener el session_token de GLPI");
    
    try {
        const [resItems, resUnits, entRes] = await Promise.all([
            fetch(`${GLPI_URL}/CartridgeItem?range=0-100`, {
                method: 'GET',
                headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN }
            }),
            fetch(`${GLPI_URL}/Cartridge?range=0-1000`, {
                method: 'GET',
                headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN }
            }),
            fetch(`${GLPI_URL}/Entity?range=0-50`, {
                method: 'GET',
                headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN }
            })
        ]);
        
        const items = await resItems.json();
        const units = await resUnits.json();
        const entities = await entRes.json();

        // Entity map
        const entityMap = {};
        if (Array.isArray(entities)) {
            entities.forEach(e => {
                let locName = e.name; 
                if (e.name === 'JUBI') {
                    locName = 'Santa Fe';
                } else if (e.name === 'JUBI Rosario') {
                    locName = 'Rosario';
                } else if (e.name.toLowerCase().includes('rosario')) {
                    locName = 'Rosario';
                } else if (e.name.toLowerCase().includes('buenos aires')) {
                    locName = 'Buenos Aires';
                } else if (e.name.toLowerCase().includes('jubi')) {
                    locName = 'Santa Fe';
                }
                entityMap[e.id] = locName;
            });
        }

        // Count new/available cartridges
        const countByItem = {};
        if (Array.isArray(units)) {
            for(const c of units) {
                if(!countByItem[c.cartridgeitems_id]) countByItem[c.cartridgeitems_id] = 0;
                if(!c.date_use && !c.date_out) {
                    countByItem[c.cartridgeitems_id]++;
                }
            }
        }

        // Kill session
        fetch(`${GLPI_URL}/killSession`, {
            method: 'GET',
            headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN }
        }).catch(e => console.error("Error matando sesión:", e.message));

        if (Array.isArray(items)) {
            return items.map(item => {
                item.stock_available = countByItem[item.id] || 0;
                item.delegacion = entityMap[item.entities_id] || 'Desconocida';
                item.area = 'Sistemas'; // Toners don't have area, just entity
                return item;
            });
        }
        return items;
    } catch (error) {
        console.error(`GLPI Fetch Error:`, error.message);
        throw error;
    }
}

async function getTonersConsumo(year, delegacionFilter) {
    const sessionToken = await getSessionToken();
    if (!sessionToken) throw new Error("No se pudo obtener el session_token de GLPI");
    
    try {
        const [resItems, resUnits, entRes] = await Promise.all([
            fetch(`${GLPI_URL}/CartridgeItem?range=0-500`, {
                method: 'GET',
                headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN }
            }),
            fetch(`${GLPI_URL}/Cartridge?range=0-5000`, {
                method: 'GET',
                headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN }
            }),
            fetch(`${GLPI_URL}/Entity?range=0-50`, {
                method: 'GET',
                headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN }
            })
        ]);
        
        const items = await resItems.json();
        const units = await resUnits.json();
        const entities = await entRes.json();

        // Kill session
        fetch(`${GLPI_URL}/killSession`, {
            method: 'GET',
            headers: { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN }
        }).catch(e => console.error("Error matando sesión:", e.message));

        // Entity map
        const entityMap = {};
        if (Array.isArray(entities)) {
            entities.forEach(e => {
                let locName = e.name; 
                if (e.name === 'JUBI') locName = 'Santa Fe';
                else if (e.name === 'JUBI Rosario') locName = 'Rosario';
                else if (e.name.toLowerCase().includes('rosario')) locName = 'Rosario';
                else if (e.name.toLowerCase().includes('buenos aires')) locName = 'Buenos Aires';
                else if (e.name.toLowerCase().includes('jubi')) locName = 'Santa Fe';
                entityMap[e.id] = locName;
            });
        }

        const itemNameMap = {};
        if (Array.isArray(items)) {
            items.forEach(i => itemNameMap[i.id] = i.name);
        }

        const targetYear = year ? year.toString() : new Date().getFullYear().toString();

        const consumed = (Array.isArray(units) ? units : []).filter(c => {
            const loc = entityMap[c.entities_id] || 'Desconocida';
            if (delegacionFilter && delegacionFilter !== 'Todas' && loc !== delegacionFilter) return false;

            const usedInYear = c.date_use && c.date_use.startsWith(targetYear);
            const outInYear = c.date_out && c.date_out.startsWith(targetYear);
            return usedInYear || outInYear;
        });

        const countByName = {};
        consumed.forEach(c => {
            const name = itemNameMap[c.cartridgeitems_id] || `ID ${c.cartridgeitems_id}`;
            countByName[name] = (countByName[name] || 0) + 1;
        });

        const sortedModels = Object.entries(countByName)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);

        const total = consumed.length;
        
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth() + 1;
        let months = 12;
        if (parseInt(targetYear) === currentYear) {
            months = currentMonth;
        } else if (parseInt(targetYear) > currentYear) {
            months = 1;
        }

        const average = (total / months).toFixed(1);

        return {
            year: targetYear,
            delegacion: delegacionFilter || 'Todas',
            total,
            average,
            models: sortedModels
        };

    } catch (error) {
        console.error(`GLPI Fetch Error:`, error.message);
        throw error;
    }
}

async function getComputers() {
    const sessionToken = await getSessionToken();
    if (!sessionToken) throw new Error("No se pudo obtener el session_token de GLPI");

    try {
        const h = { 'Session-Token': sessionToken, 'App-Token': GLPI_APP_TOKEN };

        // Fetch all computers (up to 500) and all lookup tables in parallel
        const [computersRes, typesRes, modelsRes, mansRes, locsRes, statesRes, osRes, itemOsRes] = await Promise.all([
            fetch(`${GLPI_URL}/Computer?range=0-500`, { headers: h }),
            fetch(`${GLPI_URL}/ComputerType?range=0-100`, { headers: h }),
            fetch(`${GLPI_URL}/ComputerModel?range=0-200`, { headers: h }),
            fetch(`${GLPI_URL}/Manufacturer?range=0-500`, { headers: h }),
            fetch(`${GLPI_URL}/Location?range=0-200`, { headers: h }),
            fetch(`${GLPI_URL}/State?range=0-50`, { headers: h }),
            fetch(`${GLPI_URL}/OperatingSystem?range=0-50`, { headers: h }),
            fetch(`${GLPI_URL}/Item_OperatingSystem?range=0-500&searchText[itemtype]=Computer`, { headers: h })
        ]);

        const computers = await computersRes.json();
        const types = await typesRes.json();
        const models = await modelsRes.json();
        const mans = await mansRes.json();
        const locs = await locsRes.json();
        const states = await statesRes.json();
        const oss = await osRes.json();
        const itemOs = await itemOsRes.json();

        // Kill session
        fetch(`${GLPI_URL}/killSession`, {
            method: 'GET',
            headers: h
        }).catch(e => console.error("Error matando sesión:", e.message));

        // Build lookup maps
        const typeMap = {};
        if (Array.isArray(types)) types.forEach(t => typeMap[t.id] = t.name);

        const modelMap = {};
        if (Array.isArray(models)) models.forEach(m => modelMap[m.id] = m.name);

        const manMap = {};
        if (Array.isArray(mans)) mans.forEach(m => manMap[m.id] = m.name);

        const locMap = {};
        const delegacionMap = {};
        if (Array.isArray(locs)) {
            locs.forEach(l => {
                const fullName = l.completename || l.name || '';
                locMap[l.id] = fullName;
                delegacionMap[l.id] = fullName.includes('>') ? fullName.split('>')[0].trim() : fullName;
            });
        }

        const stateMap = {};
        if (Array.isArray(states)) states.forEach(s => stateMap[s.id] = s.name);

        const osMap = {};
        if (Array.isArray(oss)) oss.forEach(o => osMap[o.id] = o.name);

        // Map computer ID -> OS name via Item_OperatingSystem pivot table
        const computerOsMap = {};
        if (Array.isArray(itemOs)) {
            itemOs.forEach(io => {
                if (io.itemtype === 'Computer' && io.items_id) {
                    computerOsMap[io.items_id] = osMap[io.operatingsystems_id] || '-';
                }
            });
        }

        if (!Array.isArray(computers)) return [];

        // Filter out deleted and template entries, then map fields
        return computers
            .filter(c => !c.is_deleted && !c.is_template)
            .map(c => ({
                glpi_id: c.id,
                nombre_equipo: c.name || '-',
                tipo: typeMap[c.computertypes_id] || '-',
                marca: manMap[c.manufacturers_id] || '-',
                modelo: modelMap[c.computermodels_id] || '-',
                serial: c.serial || '-',
                ip: '-',
                so: computerOsMap[c.id] || '-',
                usuario_asignado: '-',
                area: locMap[c.locations_id] || '-',
                delegacion: delegacionMap[c.locations_id] || 'Desconocida',
                estado: stateMap[c.states_id] || 'Activo',
                fecha_alta: c.date_creation ? c.date_creation.split(' ')[0] : new Date().toISOString().split('T')[0],
                notas: `Importado desde GLPI (ID: ${c.id})`
            }));
    } catch (error) {
        console.error('GLPI getComputers Error:', error.message);
        throw error;
    }
}

module.exports = {
    getPrinters,
    getToners,
    getTonersConsumo,
    getComputers
};
