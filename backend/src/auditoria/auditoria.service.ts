import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { AuditoriaLog, AccionAuditoria } from './entities/auditoria-log.entity';
import { CreateAuditoriaLogDto } from './dto/create-auditoria-log.dto';

@Injectable()
export class AuditoriaService {
  constructor(
    @InjectRepository(AuditoriaLog)
    private readonly auditoriaRepo: Repository<AuditoriaLog>,
  ) {}

  async create(dto: CreateAuditoriaLogDto) {
    const log = this.auditoriaRepo.create(dto);
    return this.auditoriaRepo.save(log);
  }

  async registrar(
    modulo: string,
    accion: AccionAuditoria,
    usuarioId?: number,
    usuarioNombre?: string,
    entidad?: string,
    entidadId?: number,
    descripcion?: string,
    datosAnteriores?: Record<string, any>,
    datosNuevos?: Record<string, any>,
    ipAddress?: string,
    userAgent?: string,
    exito: boolean = true,
    mensajeError?: string,
  ) {
    const log = this.auditoriaRepo.create({
      modulo,
      accion,
      usuarioId: usuarioId || null,
      usuarioNombre: usuarioNombre || null,
      entidad: entidad || null,
      entidadId: entidadId || null,
      descripcion: descripcion || null,
      datosAnteriores: datosAnteriores || null,
      datosNuevos: datosNuevos || null,
      ipAddress: ipAddress || null,
      userAgent: userAgent || null,
      exito,
      mensajeError: mensajeError || null,
    });
    return this.auditoriaRepo.save(log);
  }

  findAll() {
    return this.auditoriaRepo.find({
      order: { createdAt: 'DESC' },
      take: 1000,
    });
  }

  findByUsuario(usuarioId: number) {
    return this.auditoriaRepo.find({
      where: { usuarioId },
      order: { createdAt: 'DESC' },
      take: 500,
    });
  }

  findByModulo(modulo: string) {
    return this.auditoriaRepo.find({
      where: { modulo },
      order: { createdAt: 'DESC' },
      take: 500,
    });
  }

  findByEntidad(entidad: string, entidadId: number) {
    return this.auditoriaRepo.find({
      where: { entidad, entidadId },
      order: { createdAt: 'DESC' },
    });
  }

  findByFecha(fechaInicio: Date, fechaFin: Date) {
    return this.auditoriaRepo.find({
      where: {
        createdAt: Between(fechaInicio, fechaFin),
      },
      order: { createdAt: 'DESC' },
    });
  }

  findByAccion(accion: AccionAuditoria) {
    return this.auditoriaRepo.find({
      where: { accion },
      order: { createdAt: 'DESC' },
      take: 500,
    });
  }

  findOne(id: number) {
    return this.auditoriaRepo.findOneByOrFail({ id });
  }

  async obtenerResumen() {
    const total = await this.auditoriaRepo.count();
    const exitosos = await this.auditoriaRepo.count({ where: { exito: true } });
    const fallidos = await this.auditoriaRepo.count({ where: { exito: false } });
    
    const porModulo = await this.auditoriaRepo
      .createQueryBuilder('log')
      .select('log.modulo', 'modulo')
      .addSelect('COUNT(*)', 'total')
      .groupBy('log.modulo')
      .getRawMany();

    const porAccion = await this.auditoriaRepo
      .createQueryBuilder('log')
      .select('log.accion', 'accion')
      .addSelect('COUNT(*)', 'total')
      .groupBy('log.accion')
      .getRawMany();

    return {
      total,
      exitosos,
      fallidos,
      porModulo,
      porAccion,
    };
  }
}
