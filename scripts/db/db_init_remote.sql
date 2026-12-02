CREATE USER IF NOT EXISTS 'app_user'@'%' IDENTIFIED BY '<tu_db_password>';
GRANT ALL PRIVILEGES ON gestion_pcs_db.* TO 'app_user'@'%';
FLUSH PRIVILEGES;
