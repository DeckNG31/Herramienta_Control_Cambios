CREATE DATABASE IF NOT EXISTS gestion_pcs_db;
CREATE USER IF NOT EXISTS 'app_user'@'localhost' IDENTIFIED BY '<tu_db_password>';
GRANT ALL PRIVILEGES ON gestion_pcs_db.* TO 'app_user'@'localhost';
FLUSH PRIVILEGES;

USE gestion_pcs_db;

CREATE TABLE IF NOT EXISTS wiki_entries (
  id VARCHAR(50) PRIMARY KEY,
  titulo VARCHAR(255) NOT NULL,
  categoria VARCHAR(50) NOT NULL,
  contenido TEXT NOT NULL,
  enlaces TEXT,
  fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  activo BOOLEAN DEFAULT 1
);
