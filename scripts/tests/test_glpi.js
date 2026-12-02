const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

async function testGLPI() {
    const glpiUrl = process.env.GLPI_URL || 'http://10.1.80.13/glpi/apirest.php';
    const token = process.env.GLPI_APP_TOKEN;
    
    console.log("Iniciando prueba de conexión a GLPI...");

    try {
        console.log("Probando como user_token en /initSession...");
        const resSession = await fetch(`${glpiUrl}/initSession`, {
            method: 'GET',
            headers: {
                'Authorization': `user_token ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        const rawText = await resSession.text();
        console.log("Raw Response /initSession:", rawText.substring(0, 500));
        
        try {
            const sessionData = JSON.parse(rawText);
            console.log("Respuesta JSON initSession:", sessionData);
            
            if (sessionData.session_token) {
                console.log("\n✅ ¡Token válido! Se obtuvo el session_token:", sessionData.session_token);
            }
        } catch(err) {
            console.log("No es JSON válido.");
        }
    } catch (e) {
        console.error("Error al conectar con GLPI:", e.message);
    }
}

testGLPI();
