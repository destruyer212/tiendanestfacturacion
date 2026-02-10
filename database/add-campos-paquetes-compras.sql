-- ============================================================================
-- MIGRACIÓN: Agregar campos de conversión de paquetes a unidades
-- Base de Datos: tienda_pos
-- Descripción: Agrega campos cantidadPaquetes y unidadesPorPaquete a 
--              detalles_orden_compra para soportar conversión de unidades
-- ============================================================================

USE tienda_pos;

-- ============================================================================
-- AGREGAR CAMPOS A: detalles_orden_compra
-- ============================================================================

ALTER TABLE detalles_orden_compra
ADD COLUMN cantidadPaquetes INT NULL AFTER subtotal,
ADD COLUMN unidadesPorPaquete INT NULL AFTER cantidadPaquetes;

-- ============================================================================
-- COMENTARIOS
-- ============================================================================

-- Estos campos permiten registrar compras en paquetes y convertirlas 
-- automáticamente a unidades para el inventario.
-- Ejemplo: 10 paquetes de cigarrillos × 20 unidades/paquete = 200 unidades
-- ============================================================================
