// GLPI 11 - Certificado auto-firmado
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
require('dotenv').config();

const app = require('./src/app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor iniciado y escuchando en http://0.0.0.0:${PORT}`);
});
