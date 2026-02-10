import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, MoreThan, Between } from 'typeorm';
import { Producto } from '../productos/entities/producto.entity';

@Injectable()
export class InventarioService {
  constructor(
    @InjectRepository(Producto)
    private productoRepository: Repository<Producto>,
  ) {}

  async getInventarioCompleto() {
    const productos = await this.productoRepository.find({
      where: { activo: true },
      relations: ['categoria'],
      order: { nombre: 'ASC' },
    });

    const totalProductos = productos.length;
    const totalStock = productos.reduce((sum, p) => sum + p.stock, 0);
    const valorTotal = productos.reduce(
      (sum, p) => sum + p.stock * Number(p.precio),
      0,
    );
    const productosBajoStock = productos.filter((p) => p.stock < 10 && p.stock > 0).length;
    const productosSinStock = productos.filter((p) => p.stock === 0).length;
    const productosSobreStock = productos.filter((p) => p.stock > 50).length;
    
    // Calcular valor promedio por producto
    const valorPromedio = totalProductos > 0 ? valorTotal / totalProductos : 0;
    
    // Productos más valiosos (top 5)
    const productosValiosos = productos
      .map(p => ({
        ...p,
        valorTotal: p.stock * Number(p.precio),
      }))
      .sort((a, b) => b.valorTotal - a.valorTotal)
      .slice(0, 5);

    // Estadísticas por categoría
    const estadisticasPorCategoria = this.calcularEstadisticasPorCategoria(productos);

    return {
      productos,
      resumen: {
        totalProductos,
        totalStock,
        valorTotal: Number(valorTotal.toFixed(2)),
        valorPromedio: Number(valorPromedio.toFixed(2)),
        productosBajoStock,
        productosSinStock,
        productosSobreStock,
        productosValiosos: productosValiosos.map(p => ({
          id: p.id,
          nombre: p.nombre,
          stock: p.stock,
          precio: p.precio,
          valorTotal: Number(p.valorTotal.toFixed(2)),
        })),
        estadisticasPorCategoria,
      },
    };
  }

  async getInventarioPorCategoria(categoriaId: number) {
    const productos = await this.productoRepository.find({
      where: { activo: true, categoriaId },
      relations: ['categoria'],
      order: { nombre: 'ASC' },
    });

    const valorTotal = productos.reduce(
      (sum, p) => sum + p.stock * Number(p.precio),
      0,
    );

    return {
      productos,
      resumen: {
        totalProductos: productos.length,
        totalStock: productos.reduce((sum, p) => sum + p.stock, 0),
        valorTotal: Number(valorTotal.toFixed(2)),
      },
    };
  }

  async getProductosBajoStock(limite: number = 10) {
    return await this.productoRepository.find({
      where: { activo: true, stock: LessThan(limite) },
      relations: ['categoria'],
      order: { stock: 'ASC' },
    });
  }

  async getProductosSinStock() {
    return await this.productoRepository.find({
      where: { activo: true, stock: 0 },
      relations: ['categoria'],
      order: { nombre: 'ASC' },
    });
  }

  async getProductosPorRangoStock(min: number, max: number) {
    return await this.productoRepository.find({
      where: { activo: true, stock: Between(min, max) },
      relations: ['categoria'],
      order: { stock: 'ASC' },
    });
  }

  async getProductosMasVendidos(limite: number = 10) {
    // Esta función requeriría join con ventas, por ahora retornamos productos con más stock
    return await this.productoRepository.find({
      where: { activo: true },
      relations: ['categoria'],
      order: { stock: 'DESC' },
      take: limite,
    });
  }

  private calcularEstadisticasPorCategoria(productos: Producto[]) {
    const categoriasMap = new Map();

    productos.forEach(producto => {
      const categoriaId = producto.categoriaId || 0;
      const categoriaNombre = producto.categoria?.nombre || 'Sin Categoría';

      if (!categoriasMap.has(categoriaId)) {
        categoriasMap.set(categoriaId, {
          id: categoriaId,
          nombre: categoriaNombre,
          totalProductos: 0,
          totalStock: 0,
          valorTotal: 0,
        });
      }

      const categoria = categoriasMap.get(categoriaId);
      categoria.totalProductos++;
      categoria.totalStock += producto.stock;
      categoria.valorTotal += producto.stock * Number(producto.precio);
    });

    return Array.from(categoriasMap.values()).map(cat => ({
      ...cat,
      valorTotal: Number(cat.valorTotal.toFixed(2)),
    }));
  }
}
