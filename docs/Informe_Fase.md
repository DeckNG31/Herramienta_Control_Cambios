# Informe de Fase: Migración y Despliegue a Producción
**Proyecto:** APP Gestión de PCs
**Fecha:** Junio 2026

---

## 1. Migración Arquitectónica (De Apps Script a Servidor Propio)
El objetivo principal de esta fase fue desacoplar la aplicación de la infraestructura de Google Apps Script y trasladarla a un servidor bajo el control total de la empresa, ganando velocidad, privacidad y flexibilidad.
- Se extrajeron todos los archivos frontend (`HTML`, `CSS` y `JS`) y se convirtieron a estándares web tradicionales.
- Se abandonó Google Sheets como base de datos en favor de un motor robusto y escalable (**MariaDB**).

## 2. Desarrollo del Backend (API REST)
Se construyó desde cero un servidor utilizando **Node.js** y **Express**.
- **Endpoints creados:** Se programaron rutas para gestionar equipos (`GET`, `POST`, `PUT`, `DELETE` en `/api/pcs`) y para el historial (`/api/historial`).
- **Seguridad y Persistencia:** Se implementó `mysql2` con manejo de Pool de Conexiones para interactuar con MariaDB, previniendo inyecciones SQL y mejorando el tiempo de respuesta.

## 3. Refactorización del Frontend y Adaptador (Proxy)
Para evitar tener que reescribir toda la Interfaz de Usuario y su lógica:
- Se programó un *Mock Adapter* en `webapp_scripts.js` que intercepta las antiguas llamadas a `google.script.run`.
- Este adaptador traduce en tiempo real las solicitudes a peticiones HTTP (mediante `fetch`) dirigidas a nuestra nueva API REST.
- Esto permitió reutilizar casi el 100% de la interfaz gráfica original.

## 4. Corrección de Bugs y Nuevas Funcionalidades
A medida que se realizaba la migración, se implementaron mejoras clave solicitadas por los usuarios:
- **Dashboard Interactivo:** Se vincularon las tarjetas de métricas del inicio (Total de equipos, cambios este mes, etc.) a nuevos endpoints del servidor para que muestren datos reales.
- **Filtrado Avanzado e Instantáneo:** Se reescribió la lógica del Historial para que, al buscar por PC, Tipo, Estado o texto, el filtro se realice localmente a máxima velocidad sin esperar respuesta del servidor.
- **Edición de Registros:** Se arreglaron problemas críticos donde fallaba la carga al intentar editar tanto equipos como entradas del historial, ajustando el envío correcto de Identificadores Únicos en lugar de nombres.

## 5. Despliegue en Máquina Virtual Linux (Producción)
La etapa final consistió en llevar la aplicación desde el entorno de desarrollo local (Windows) al servidor Linux oficial (`10.1.80.29`).
- **Empaquetado Offline:** Debido a que el servidor de producción no contaba con resolución de red externa (DNS/Internet) para instalar librerías mediante `npm`, se elaboró un script que comprimió el proyecto completo, incluyendo sus dependencias instaladas, y lo transfirió vía SSH de forma transparente.
- **SystemD (Servicio Nativo):** Para asegurar alta disponibilidad, en lugar de usar herramientas de terceros, la aplicación se registró directamente en el sistema operativo Linux a través de un servicio `systemd` (`app-gestion-pcs.service`).
- **Alta Disponibilidad:** Gracias a esta configuración, si ocurre un corte de luz o el servidor se reinicia, la aplicación web arrancará automáticamente en segundo plano, estando siempre disponible en la red local bajo el puerto 3000.
