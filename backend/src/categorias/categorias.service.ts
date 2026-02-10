import { Injectable, NotFoundException, BadRequestException, ConflictException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Categoria } from './entities/categoria.entity';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';
import { normalizarNombreCategoria } from './utils/normalize.util';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { AccionAuditoria } from '../auditoria/entities/auditoria-log.entity';

@Injectable()
export class CategoriasService {
  constructor(
    @InjectRepository(Categoria)
    private categoriaRepository: Repository<Categoria>,
    @Inject(forwardRef(() => AuditoriaService))
    private auditoriaService: AuditoriaService,
  ) {}

  async create(createCategoriaDto: CreateCategoriaDto): Promise<Categoria> {
    // Validar nombre no vacío
    const nombreTrimmed = createCategoriaDto.nombre?.trim();
    if (!nombreTrimmed || nombreTrimmed.length === 0) {
      throw new BadRequestException('El nombre de la categoría no puede estar vacío');
    }

    // Normalizar nombre
    const nombreNormalizado = normalizarNombreCategoria(nombreTrimmed);

    // Verificar si ya existe una categoría con el mismo nombre normalizado
    const categoriaExistente = await this.categoriaRepository.findOne({
      where: { nombreNormalizado },
    });

    if (categoriaExistente) {
      throw new ConflictException(
        `Ya existe una categoría con el nombre "${categoriaExistente.nombre}". Los nombres se comparan sin tildes y en mayúsculas.`,
      );
    }

    const categoria = this.categoriaRepository.create({
      ...createCategoriaDto,
      nombre: nombreTrimmed,
      nombreNormalizado,
    });
    const categoriaGuardada = await this.categoriaRepository.save(categoria);
    
    // Registrar en auditoría
    try {
      await this.auditoriaService.registrar(
        'categorias',
        AccionAuditoria.CREATE,
        undefined,
        undefined,
        'Categoria',
        categoriaGuardada.id,
        `Categoría creada: ${categoriaGuardada.nombre}`,
        null,
        createCategoriaDto,
        undefined,
        undefined,
        true,
      );
    } catch (error) {
      console.error('Error al registrar en auditoría:', error);
    }
    
    return categoriaGuardada;
  }

  async findAll(includeInactivas: boolean = false): Promise<Categoria[]> {
    const where = includeInactivas ? {} : { activa: true };
    return await this.categoriaRepository.find({
      where,
      order: { nombre: 'ASC' },
    });
  }

  async buscar(busqueda: string): Promise<Categoria[]> {
    const busquedaNormalizada = normalizarNombreCategoria(busqueda);
    return await this.categoriaRepository
      .createQueryBuilder('categoria')
      .where('categoria.nombreNormalizado LIKE :busqueda', {
        busqueda: `%${busquedaNormalizada}%`,
      })
      .orWhere('categoria.nombre LIKE :busquedaOriginal', {
        busquedaOriginal: `%${busqueda}%`,
      })
      .orderBy('categoria.nombre', 'ASC')
      .getMany();
  }

  async findOne(id: number): Promise<Categoria> {
    const categoria = await this.categoriaRepository.findOne({
      where: { id },
    });
    if (!categoria) {
      throw new NotFoundException(`Categoría con ID ${id} no encontrada`);
    }
    return categoria;
  }

  async update(
    id: number,
    updateCategoriaDto: UpdateCategoriaDto,
  ): Promise<Categoria> {
    const categoria = await this.findOne(id);

    // Si se actualiza el nombre, validar y normalizar
    if (updateCategoriaDto.nombre !== undefined) {
      const nombreTrimmed = updateCategoriaDto.nombre?.trim();
      if (!nombreTrimmed || nombreTrimmed.length === 0) {
        throw new BadRequestException('El nombre de la categoría no puede estar vacío');
      }

      const nombreNormalizado = normalizarNombreCategoria(nombreTrimmed);

      // Verificar si ya existe otra categoría con el mismo nombre normalizado
      const categoriaExistente = await this.categoriaRepository.findOne({
        where: { nombreNormalizado },
      });

      if (categoriaExistente && categoriaExistente.id !== id) {
        throw new ConflictException(
          `Ya existe una categoría con el nombre "${categoriaExistente.nombre}". Los nombres se comparan sin tildes y en mayúsculas.`,
        );
      }

      categoria.nombre = nombreTrimmed;
      categoria.nombreNormalizado = nombreNormalizado;
    }

    // Actualizar otros campos
    if (updateCategoriaDto.descripcion !== undefined) {
      categoria.descripcion = updateCategoriaDto.descripcion;
    }
    if (updateCategoriaDto.activa !== undefined) {
      categoria.activa = updateCategoriaDto.activa;
    }

    const categoriaActualizada = await this.categoriaRepository.save(categoria);
    
    // Registrar en auditoría
    try {
      await this.auditoriaService.registrar(
        'categorias',
        AccionAuditoria.UPDATE,
        undefined,
        undefined,
        'Categoria',
        id,
        `Categoría actualizada: ${categoriaActualizada.nombre}`,
        null,
        updateCategoriaDto,
        undefined,
        undefined,
        true,
      );
    } catch (error) {
      console.error('Error al registrar en auditoría:', error);
    }
    
    return categoriaActualizada;
  }

  async remove(id: number): Promise<void> {
    const categoria = await this.findOne(id);
    const datosAnteriores = { ...categoria };
    categoria.activa = false;
    await this.categoriaRepository.save(categoria);
    
    // Registrar en auditoría
    try {
      await this.auditoriaService.registrar(
        'categorias',
        AccionAuditoria.DELETE,
        undefined,
        undefined,
        'Categoria',
        id,
        `Categoría inactivada: ${categoria.nombre}`,
        datosAnteriores,
        { activa: false },
        undefined,
        undefined,
        true,
      );
    } catch (error) {
      console.error('Error al registrar en auditoría:', error);
    }
  }

  async toggleActiva(id: number): Promise<Categoria> {
    const categoria = await this.findOne(id);
    const estadoAnterior = categoria.activa;
    categoria.activa = !categoria.activa;
    const categoriaActualizada = await this.categoriaRepository.save(categoria);
    
    // Registrar en auditoría
    try {
      await this.auditoriaService.registrar(
        'categorias',
        AccionAuditoria.UPDATE,
        undefined,
        undefined,
        'Categoria',
        id,
        `Categoría ${categoriaActualizada.activa ? 'activada' : 'inactivada'}: ${categoriaActualizada.nombre}`,
        { activa: estadoAnterior },
        { activa: categoriaActualizada.activa },
        undefined,
        undefined,
        true,
      );
    } catch (error) {
      console.error('Error al registrar en auditoría:', error);
    }
    
    return categoriaActualizada;
  }
}
