import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { ConfiguracionImpuesto } from './entities/configuracion-impuesto.entity';
import { MetodoPago } from './entities/metodo-pago.entity';
import { ConfiguracionImpresora } from './entities/configuracion-impresora.entity';
import { ConfiguracionSecreta } from './entities/configuracion-secreta.entity';
import { CreateImpuestoDto } from './dto/create-impuesto.dto';
import { UpdateImpuestoDto } from './dto/update-impuesto.dto';
import { CreateMetodoPagoDto } from './dto/create-metodo-pago.dto';
import { UpdateMetodoPagoDto } from './dto/update-metodo-pago.dto';
import { CreateImpresoraDto } from './dto/create-impresora.dto';
import { UpdateImpresoraDto } from './dto/update-impresora.dto';
import { CreateSecretoDto } from './dto/create-secreto.dto';
import { UpdateSecretoDto } from './dto/update-secreto.dto';
import { createHash, randomBytes, createCipheriv, createDecipheriv } from 'crypto';

@Injectable()
export class ConfiguracionService {
  constructor(
    @InjectRepository(ConfiguracionImpuesto)
    private readonly impuestoRepo: Repository<ConfiguracionImpuesto>,
    @InjectRepository(MetodoPago)
    private readonly metodoPagoRepo: Repository<MetodoPago>,
    @InjectRepository(ConfiguracionImpresora)
    private readonly impresoraRepo: Repository<ConfiguracionImpresora>,
    @InjectRepository(ConfiguracionSecreta)
    private readonly secretaRepo: Repository<ConfiguracionSecreta>,
  ) {}

  private getSecretsKey() {
    const raw = process.env.SECRETS_KEY;
    if (!raw) {
      throw new BadRequestException('Falta SECRETS_KEY en el entorno');
    }
    return createHash('sha256').update(raw).digest();
  }

  private encrypt(value: string) {
    const key = this.getSecretsKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
  }

  private decrypt(payload: string) {
    const [ivB64, tagB64, dataB64] = payload.split(':');
    if (!ivB64 || !tagB64 || !dataB64) {
      throw new BadRequestException('Secreto inválido');
    }
    const key = this.getSecretsKey();
    const iv = Buffer.from(ivB64, 'base64');
    const tag = Buffer.from(tagB64, 'base64');
    const data = Buffer.from(dataB64, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    return decrypted.toString('utf8');
  }

  // ========== IMPUESTOS ==========
  findAllImpuestos() {
    return this.impuestoRepo.find({
      order: { nombre: 'ASC' },
    });
  }

  findImpuestosActivos() {
    return this.impuestoRepo.find({
      where: { activo: true },
      order: { nombre: 'ASC' },
    });
  }

  findImpuestoPorDefecto() {
    return this.impuestoRepo.findOne({
      where: { aplicaPorDefecto: true, activo: true },
    });
  }

  findOneImpuesto(id: number) {
    return this.impuestoRepo.findOneByOrFail({ id });
  }

  async createImpuesto(dto: CreateImpuestoDto) {
    const impuesto = this.impuestoRepo.create({
      ...dto,
      activo: dto.activo ?? true,
      aplicaPorDefecto: dto.aplicaPorDefecto ?? false,
    });
    return this.impuestoRepo.save(impuesto);
  }

  async updateImpuesto(id: number, dto: UpdateImpuestoDto) {
    await this.impuestoRepo.update(id, dto);
    return this.findOneImpuesto(id);
  }

  async removeImpuesto(id: number) {
    await this.impuestoRepo.delete(id);
    return { deleted: true };
  }

  // ========== MÉTODOS DE PAGO ==========
  findAllMetodosPago() {
    return this.metodoPagoRepo.find({
      order: { orden: 'ASC', nombre: 'ASC' },
    });
  }

  findMetodosPagoActivos() {
    return this.metodoPagoRepo.find({
      where: { activo: true },
      order: { orden: 'ASC', nombre: 'ASC' },
    });
  }

  findOneMetodoPago(id: number) {
    return this.metodoPagoRepo.findOneByOrFail({ id });
  }

  async createMetodoPago(dto: CreateMetodoPagoDto) {
    const metodoPago = this.metodoPagoRepo.create({
      ...dto,
      activo: dto.activo ?? true,
      requiereReferencia: dto.requiereReferencia ?? false,
      permiteCambio: dto.permiteCambio ?? true,
      orden: dto.orden ?? 0,
    });
    return this.metodoPagoRepo.save(metodoPago);
  }

  async updateMetodoPago(id: number, dto: UpdateMetodoPagoDto) {
    await this.metodoPagoRepo.update(id, dto);
    return this.findOneMetodoPago(id);
  }

  async removeMetodoPago(id: number) {
    await this.metodoPagoRepo.delete(id);
    return { deleted: true };
  }

  // ========== IMPRESORAS ==========
  findAllImpresoras() {
    return this.impresoraRepo.find({
      order: { nombre: 'ASC' },
    });
  }

  findImpresorasActivas() {
    return this.impresoraRepo.find({
      where: { activa: true },
      order: { nombre: 'ASC' },
    });
  }

  findImpresoraPorTipo(tipo: string) {
    return this.impresoraRepo.find({
      where: { tipo: tipo as any, activa: true },
      order: { nombre: 'ASC' },
    });
  }

  findOneImpresora(id: number) {
    return this.impresoraRepo.findOneByOrFail({ id });
  }

  async createImpresora(dto: CreateImpresoraDto) {
    const impresora = this.impresoraRepo.create({
      ...dto,
      activa: dto.activa ?? true,
      anchoPapel: dto.anchoPapel ?? 80,
      altoPapel: dto.altoPapel ?? 200,
      margenSuperior: dto.margenSuperior ?? 0,
      margenInferior: dto.margenInferior ?? 0,
      margenIzquierdo: dto.margenIzquierdo ?? 0,
      margenDerecho: dto.margenDerecho ?? 0,
      fuente: dto.fuente ?? 'Arial',
      tamanoFuente: dto.tamanoFuente ?? 12,
      cortarAutomatico: dto.cortarAutomatico ?? true,
      abrirCajon: dto.abrirCajon ?? false,
    });
    return this.impresoraRepo.save(impresora);
  }

  async updateImpresora(id: number, dto: UpdateImpresoraDto) {
    await this.impresoraRepo.update(id, dto);
    return this.findOneImpresora(id);
  }

  async removeImpresora(id: number) {
    await this.impresoraRepo.delete(id);
    return { deleted: true };
  }

  // ========== SECRETOS ==========
  async findAllSecretos() {
    const secretos = await this.secretaRepo.find({ order: { updatedAt: 'DESC' } });
    return secretos.map((s) => ({
      id: s.id,
      key: s.key,
      label: s.label,
      description: s.description,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }));
  }

  async createSecreto(dto: CreateSecretoDto) {
    const existente = await this.secretaRepo.findOne({ where: { key: dto.key } });
    if (existente) {
      existente.label = dto.label.trim();
      existente.description = dto.description?.trim() || null;
      existente.encryptedValue = this.encrypt(dto.token);
      const saved = await this.secretaRepo.save(existente);
      return {
        id: saved.id,
        key: saved.key,
        label: saved.label,
        description: saved.description,
        createdAt: saved.createdAt,
        updatedAt: saved.updatedAt,
      };
    }

    const secreto = this.secretaRepo.create({
      key: dto.key.trim(),
      label: dto.label.trim(),
      description: dto.description?.trim() || null,
      encryptedValue: this.encrypt(dto.token),
    });
    const saved = await this.secretaRepo.save(secreto);
    return {
      id: saved.id,
      key: saved.key,
      label: saved.label,
      description: saved.description,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    };
  }

  async updateSecreto(id: number, dto: UpdateSecretoDto) {
    const secreto = await this.secretaRepo.findOneByOrFail({ id });
    if (dto.label !== undefined) {
      secreto.label = dto.label.trim();
    }
    if (dto.description !== undefined) {
      secreto.description = dto.description?.trim() || null;
    }
    if (dto.token) {
      secreto.encryptedValue = this.encrypt(dto.token);
    }
    const saved = await this.secretaRepo.save(secreto);
    return {
      id: saved.id,
      key: saved.key,
      label: saved.label,
      description: saved.description,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    };
  }

  async getSecretoPorKey(key: string) {
    const secreto = await this.secretaRepo.findOne({ where: { key } });
    if (!secreto?.encryptedValue) return null;
    return this.decrypt(secreto.encryptedValue);
  }

  async getSecretoPorKeyLike(term: string) {
    const secreto = await this.secretaRepo.findOne({
      where: [{ key: Like(`%${term}%`) }, { label: Like(`%${term}%`) }],
      order: { updatedAt: 'DESC' },
    });
    if (!secreto?.encryptedValue) return null;
    return this.decrypt(secreto.encryptedValue);
  }
}
