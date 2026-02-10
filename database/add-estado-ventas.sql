-- ============================================================================
-- MIGRACIÓN: Agregar campo estado a ventas para soportar anulaciones
-- Base de Datos: tienda_pos
-- Descripción: Agrega campo estado (ACTIVA, ANULADA) a la tabla ventas
-- ============================================================================

USE tienda_pos;

-- ============================================================================
-- AGREGAR CAMPO A: ventas
-- ============================================================================

ALTER TABLE ventas
ADD COLUMN estado ENUM('ACTIVA', 'ANULADA') DEFAULT 'ACTIVA' AFTER observaciones;

-- ============================================================================
-- ACTUALIZAR VENTAS EXISTENTES
-- ============================================================================

-- Todas las ventas existentes se marcan como ACTIVAS
UPDATE ventas SET estado = 'ACTIVA' WHERE estado IS NULL;

-- ============================================================================
-- COMENTARIOS
-- ============================================================================

-- Este campo permite anular ventas y revertir el inventario automáticamente.
-- Cuando una venta se anula:
-- 1. Se marca como ANULADA
-- 2. Se revierte el stock (se agrega de vuelta al inventario)
-- 3. Se registra un movimiento de ENTRADA en el Kardex
-- ============================================================================
