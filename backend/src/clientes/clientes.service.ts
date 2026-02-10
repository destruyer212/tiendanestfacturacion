import { Injectable, NotFoundException, Inject, forwardRef, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cliente } from './entities/cliente.entity';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { AccionAuditoria } from '../auditoria/entities/auditoria-log.entity';
import { ConfiguracionService } from '../configuracion/configuracion.service';

@Injectable()
export class ClientesService {
  constructor(
    @InjectRepository(Cliente)
    private clienteRepository: Repository<Cliente>,
    @Inject(forwardRef(() => AuditoriaService))
    private auditoriaService: AuditoriaService,
    @Inject(forwardRef(() => ConfiguracionService))
    private configuracionService: ConfiguracionService,
  ) {}

  private normalizeDoc(value?: string) {
    return (value || '').replace(/\D/g, '');
  }

  async findByDni(dni: string) {
    const normalized = this.normalizeDoc(dni);
    if (!normalized) return null;
    return this.clienteRepository.findOne({ where: { dni: normalized } });
  }

  async findByRuc(ruc: string) {
    const normalized = this.normalizeDoc(ruc);
    if (!normalized) return null;
    return this.clienteRepository.findOne({ where: { ruc: normalized } });
  }

  private async consultarPeruApi(path: string) {
    const token =
      (await this.configuracionService.getSecretoPorKey('peruapi_token')) ||
      (await this.configuracionService.getSecretoPorKey('PERUAPI_TOKEN')) ||
      (await this.configuracionService.getSecretoPorKeyLike('peruapi')) ||
      process.env.PERUAPI_TOKEN;
    if (!token) {
      throw new BadRequestException('No hay token PeruAPI configurado en Credenciales Api');
    }
    const response = await fetch(`https://peruapi.com/api/${path}`, {
      headers: {
        'X-API-KEY': token,
      },
    });
    if (!response.ok) {
      throw new BadRequestException('No se pudo consultar PeruAPI');
    }
    return response.json();
  }

  async lookupCliente(params: { dni?: string; ruc?: string }) {
    if (params.dni) {
      const dni = this.normalizeDoc(params.dni);
      const existente = await this.findByDni(dni);
      if (existente) {
        return { source: 'db', cliente: existente };
      }
      const data = await this.consultarPeruApi(`dni/${encodeURIComponent(dni)}`);
      return {
        source: 'api',
        cliente: {
          tipoCliente: 'NATURAL',
          dni,
          nombre: data?.nombres || '',
          apellido: [data?.apellido_paterno, data?.apellido_materno].filter(Boolean).join(' '),
        },
      };
    }

    if (params.ruc) {
      const ruc = this.normalizeDoc(params.ruc);
      const existente = await this.findByRuc(ruc);
      if (existente) {
        return { source: 'db', cliente: existente };
      }
      const data = await this.consultarPeruApi(`ruc/${encodeURIComponent(ruc)}`);
      const direccion =
        data?.direccion ||
        data?.direccion_completa ||
        data?.domicilio_fiscal ||
        data?.direccion_fiscal ||
        data?.domicilio ||
        '';
      return {
        source: 'api',
        cliente: {
          tipoCliente: 'JURIDICA',
          ruc,
          razonSocial: data?.razon_social || data?.nombre || '',
          nombre: data?.razon_social || data?.nombre || 'Empresa',
          apellido: null,
          direccion,
        },
      };
    }

    throw new BadRequestException('Debe proporcionar DNI o RUC');
  }

  async create(createClienteDto: CreateClienteDto, usuarioId?: number, usuarioNombre?: string, ipAddress?: string, userAgent?: string): Promise<Cliente> {
    const cliente = this.clienteRepository.create(createClienteDto);
    const clienteGuardado = await this.clienteRepository.save(cliente);
    
    try {
      await this.auditoriaService.registrar(
        'clientes',
        AccionAuditoria.CREATE,
        usuarioId,
        usuarioNombre,
        'Cliente',
        clienteGuardado.id,
        `Cliente creado: ${clienteGuardado.nombre}`,
        null,
        createClienteDto,
        ipAddress,
        userAgent,
        true,
      );
    } catch (error) {
      console.error('Error al registrar en auditoría:', error);
    }
    
    return clienteGuardado;
  }

  async findAll(includeInactivos: boolean = false): Promise<Cliente[]> {
    return await this.clienteRepository.find({
      where: includeInactivos ? {} : { activo: true },
      order: { nombre: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Cliente> {
    const cliente = await this.clienteRepository.findOne({
      where: { id },
    });
    if (!cliente) {
      throw new NotFoundException(`Cliente con ID ${id} no encontrado`);
    }
    return cliente;
  }

  async update(
    id: number,
    updateClienteDto: UpdateClienteDto,
    usuarioId?: number,
    usuarioNombre?: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<Cliente> {
    const cliente = await this.findOne(id);
    const datosAnteriores = { ...cliente };
    Object.assign(cliente, updateClienteDto);
    const clienteActualizado = await this.clienteRepository.save(cliente);
    
    try {
      await this.auditoriaService.registrar(
        'clientes',
        AccionAuditoria.UPDATE,
        usuarioId,
        usuarioNombre,
        'Cliente',
        id,
        `Cliente actualizado: ${clienteActualizado.nombre}`,
        datosAnteriores,
        updateClienteDto,
        ipAddress,
        userAgent,
        true,
      );
    } catch (error) {
      console.error('Error al registrar en auditoría:', error);
    }
    
    return clienteActualizado;
  }

  async remove(id: number, usuarioId?: number, usuarioNombre?: string, ipAddress?: string, userAgent?: string): Promise<void> {
    const cliente = await this.findOne(id);
    const datosAnteriores = { ...cliente };
    cliente.activo = false;
    await this.clienteRepository.save(cliente);
    
    try {
      await this.auditoriaService.registrar(
        'clientes',
        AccionAuditoria.DELETE,
        usuarioId,
        usuarioNombre,
        'Cliente',
        id,
        `Cliente eliminado (desactivado): ${cliente.nombre}`,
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
  ): Promise<Cliente> {
    const cliente = await this.findOne(id);
    const datosAnteriores = { ...cliente };
    cliente.activo = !cliente.activo;
    const clienteActualizado = await this.clienteRepository.save(cliente);

    try {
      await this.auditoriaService.registrar(
        'clientes',
        AccionAuditoria.UPDATE,
        usuarioId,
        usuarioNombre,
        'Cliente',
        id,
        `Cliente ${clienteActualizado.activo ? 'activado' : 'inactivado'}: ${clienteActualizado.nombre}`,
        datosAnteriores,
        { activo: clienteActualizado.activo },
        ipAddress,
        userAgent,
        true,
      );
    } catch (error) {
      console.error('Error al registrar en auditoría:', error);
    }

    return clienteActualizado;
  }
}
