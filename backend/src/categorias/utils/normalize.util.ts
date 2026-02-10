/**
 * Normaliza el nombre de una categoría según el estándar:
 * - MAYÚSCULAS
 * - Sin tildes
 * - Sin espacios dobles (trim + compactar espacios)
 */
export function normalizarNombreCategoria(nombre: string): string {
  if (!nombre) return '';

  // Eliminar tildes y caracteres especiales
  const sinTildes = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/g, 'N')
    .replace(/Ñ/g, 'N');

  // Convertir a mayúsculas
  const mayusculas = sinTildes.toUpperCase();

  // Trim y compactar espacios múltiples a uno solo
  const sinEspaciosDobles = mayusculas.trim().replace(/\s+/g, ' ');

  return sinEspaciosDobles;
}
