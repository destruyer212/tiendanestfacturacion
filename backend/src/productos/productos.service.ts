import { Injectable, NotFoundException, Inject, forwardRef, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Producto } from './entities/producto.entity';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { AccionAuditoria } from '../auditoria/entities/auditoria-log.entity';
import { Categoria } from '../categorias/entities/categoria.entity';

@Injectable()
export class ProductosService {
  constructor(
    @InjectRepository(Producto)
    private productoRepository: Repository<Producto>,
    @InjectRepository(Categoria)
    private categoriaRepository: Repository<Categoria>,
    @Inject(forwardRef(() => AuditoriaService))
    private auditoriaService: AuditoriaService,
  ) {}

  private async asegurarCategoriaExiste(categoriaId?: number | null) {
    if (categoriaId === undefined || categoriaId === null) return;
    const categoria = await this.categoriaRepository.findOne({ where: { id: categoriaId } });
    if (!categoria) {
      throw new BadRequestException(`Categoría con ID ${categoriaId} no existe`);
    }
  }

  async create(createProductoDto: CreateProductoDto, usuarioId?: number, usuarioNombre?: string, ipAddress?: string, userAgent?: string): Promise<Producto> {
    await this.asegurarCategoriaExiste(createProductoDto.categoriaId);
    const producto = this.productoRepository.create(createProductoDto);
    if (createProductoDto.categoriaId !== undefined && createProductoDto.categoriaId !== null) {
      producto.categoria = { id: createProductoDto.categoriaId } as Categoria;
    }
    const productoGuardado = await this.productoRepository.save(producto);
    
    // Registrar en auditoría
    try {
      await this.auditoriaService.registrar(
        'productos',
        AccionAuditoria.CREATE,
        usuarioId,
        usuarioNombre,
        'Producto',
        productoGuardado.id,
        `Producto creado: ${productoGuardado.nombre}`,
        null,
        createProductoDto,
        ipAddress,
        userAgent,
        true,
      );
    } catch (error) {
      console.error('Error al registrar en auditoría:', error);
    }
    
    return productoGuardado;
  }

  async findAll(includeInactivos: boolean = false): Promise<Producto[]> {
    return await this.productoRepository.find({
      where: includeInactivos ? {} : { activo: true },
      relations: ['categoria'],
      order: { nombre: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Producto> {
    const producto = await this.productoRepository.findOne({
      where: { id },
      relations: ['categoria'],
    });
    if (!producto) {
      throw new NotFoundException(`Producto con ID ${id} no encontrado`);
    }
    return producto;
  }

  async findByCodigo(codigo: string): Promise<Producto> {
    const producto = await this.productoRepository.findOne({
      where: { codigo, activo: true },
      relations: ['categoria'],
    });
    if (!producto) {
      throw new NotFoundException(`Producto con código ${codigo} no encontrado`);
    }
    return producto;
  }

  async findByCodigoBarras(codigoBarras: string): Promise<Producto> {
    const producto = await this.productoRepository.findOne({
      where: { codigoBarras, activo: true },
      relations: ['categoria'],
    });
    if (!producto) {
      throw new NotFoundException(`Producto con código de barras ${codigoBarras} no encontrado`);
    }
    return producto;
  }

  async buscarPorCodigo(codigo: string): Promise<Producto> {
    // Buscar primero por código de barras, luego por código interno
    let producto = await this.productoRepository.findOne({
      where: { codigoBarras: codigo, activo: true },
      relations: ['categoria'],
    });
    
    if (!producto) {
      producto = await this.productoRepository.findOne({
        where: { codigo, activo: true },
        relations: ['categoria'],
      });
    }
    
    if (!producto) {
      throw new NotFoundException(`Producto con código ${codigo} no encontrado`);
    }
    
    return producto;
  }

  async update(
    id: number,
    updateProductoDto: UpdateProductoDto,
    usuarioId?: number,
    usuarioNombre?: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<Producto> {
    if ('categoriaId' in updateProductoDto) {
      await this.asegurarCategoriaExiste(updateProductoDto.categoriaId ?? null);
    }
    const producto = await this.findOne(id);
    const datosAnteriores = { ...producto };
    Object.assign(producto, updateProductoDto);
    if ('categoriaId' in updateProductoDto) {
      const categoriaId = updateProductoDto.categoriaId ?? null;
      producto.categoriaId = categoriaId as any;
      producto.categoria = categoriaId ? ({ id: categoriaId } as Categoria) : null;
    }
    const productoActualizado = await this.productoRepository.save(producto);
    
    // Registrar en auditoría
    try {
      await this.auditoriaService.registrar(
        'productos',
        AccionAuditoria.UPDATE,
        usuarioId,
        usuarioNombre,
        'Producto',
        id,
        `Producto actualizado: ${productoActualizado.nombre}`,
        datosAnteriores,
        updateProductoDto,
        ipAddress,
        userAgent,
        true,
      );
    } catch (error) {
      console.error('Error al registrar en auditoría:', error);
    }
    
    return productoActualizado;
  }

  async remove(id: number, usuarioId?: number, usuarioNombre?: string, ipAddress?: string, userAgent?: string): Promise<void> {
    const producto = await this.findOne(id);
    const datosAnteriores = { ...producto };
    producto.activo = false;
    await this.productoRepository.save(producto);
    
    // Registrar en auditoría
    try {
      await this.auditoriaService.registrar(
        'productos',
        AccionAuditoria.DELETE,
        usuarioId,
        usuarioNombre,
        'Producto',
        id,
        `Producto eliminado (desactivado): ${producto.nombre}`,
        datosAnteriores,
        { activo: false },
        ipAddress,
        userAgent,
        true,
      );
    } catch (error) {
      console.error('Error al registrar en auditoría:', error);
    }
  }

  async toggleActivo(
    id: number,
    usuarioId?: number,
    usuarioNombre?: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<Producto> {
    const producto = await this.findOne(id);
    const datosAnteriores = { ...producto };
    producto.activo = !producto.activo;
    const productoActualizado = await this.productoRepository.save(producto);

    try {
      await this.auditoriaService.registrar(
        'productos',
        AccionAuditoria.UPDATE,
        usuarioId,
        usuarioNombre,
        'Producto',
        id,
        `Producto ${productoActualizado.activo ? 'activado' : 'inactivado'}: ${productoActualizado.nombre}`,
        datosAnteriores,
        { activo: productoActualizado.activo },
        ipAddress,
        userAgent,
        true,
      );
    } catch (error) {
      console.error('Error al registrar en auditoría:', error);
    }

    return productoActualizado;
  }

  async updateStock(id: number, cantidad: number, setDirecto: boolean = false): Promise<Producto> {
    const producto = await this.findOne(id);
    if (setDirecto) {
      producto.stock = cantidad;
    } else {
      producto.stock += cantidad;
    }
    if (producto.stock < 0) {
      throw new Error('Stock insuficiente');
    }
    return await this.productoRepository.save(producto);
  }
}
