-- ============================================================================
-- SCRIPT DE PURGA Y REINICIO A CEROS - MISINCOL PDM (BASE DE DATOS GLOBAL)
-- Versión de Gobernanza: 2026.4.0
-- Propósito: Purgar actividades, objetivos y usuarios de prueba.
-- Conservar ÚNICAMENTE al Coordinador Nacional Hugo Solorza con clave 'coordinador2026'.
-- ============================================================================

-- ============================================================================
-- SECCIÓN A: SCRIPT PARA POSTGRESQL (misincol_db)
-- ============================================================================

-- 1. Vaciar actividades y objetivos en cascada
TRUNCATE TABLE activities, objectives CASCADE;

-- 2. Limpiar buzón de notificaciones y registros de auditoría
TRUNCATE TABLE notifications, audit_logs CASCADE;

-- 3. Eliminar todos los usuarios excepto Hugo Solorza
DELETE FROM users 
WHERE LOWER(email) <> 'coordinadorequipos@misincol.org';

-- 4. Asegurar el usuario Coordinador con su rol y contraseña oficial
-- Hash SHA-256 de 'coordinador2026': 680a05b45a86a07131d7f2ec6ddf3f37b8be7d74a003aea29be2e075b6947be9
INSERT INTO users (id, email, fullName, passwordHash, role, teamId, createdAt, updatedAt, createdBy)
VALUES (
    'usr-1795213309999-828',
    'coordinadorequipos@misincol.org',
    'Hugo Solorza',
    '680a05b45a86a07131d7f2ec6ddf3f37b8be7d74a003aea29be2e075b6947be9',
    'ROLE_NACIONAL',
    'team-pastos',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    'SYSTEM'
)
ON CONFLICT (email) DO UPDATE 
SET 
    fullName = 'Hugo Solorza',
    passwordHash = '680a05b45a86a07131d7f2ec6ddf3f37b8be7d74a003aea29be2e075b6947be9',
    role = 'ROLE_NACIONAL',
    updatedAt = CURRENT_TIMESTAMP;


-- ============================================================================
-- SECCIÓN B: SCRIPT PARA MYSQL / MARIADB
-- ============================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Vaciar actividades y objetivos
TRUNCATE TABLE activities;
TRUNCATE TABLE objectives;

-- 2. Limpiar notificaciones y auditoría
TRUNCATE TABLE notifications;
TRUNCATE TABLE audit_logs;

-- 3. Eliminar usuarios de prueba excepto Hugo Solorza
DELETE FROM users 
WHERE email <> 'coordinadorequipos@misincol.org';

-- 4. Insertar o actualizar el Coordinador Hugo Solorza
INSERT INTO users (id, email, fullName, passwordHash, role, teamId, createdAt, updatedAt, createdBy)
VALUES (
    'usr-1795213309999-828',
    'coordinadorequipos@misincol.org',
    'Hugo Solorza',
    '680a05b45a86a07131d7f2ec6ddf3f37b8be7d74a003aea29be2e075b6947be9',
    'ROLE_NACIONAL',
    'team-pastos',
    NOW(),
    NOW(),
    'SYSTEM'
)
ON DUPLICATE KEY UPDATE 
    fullName = 'Hugo Solorza',
    passwordHash = '680a05b45a86a07131d7f2ec6ddf3f37b8be7d74a003aea29be2e075b6947be9',
    role = 'ROLE_NACIONAL',
    updatedAt = NOW();

SET FOREIGN_KEY_CHECKS = 1;
