import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Proveedor } from './entities/proveedor.entity';
import { CreateProveedorDto } from './dto/create-proveedor.dto';
import { UpdateProveedorDto } from './dto/update-proveedor.dto';

@Injectable()
export class ProveedoresService {
  constructor(
    @InjectRepository(Proveedor)
    private readonly proveedorRepo: Repository<Proveedor>,
  ) {}

  findAll() {
    return this.proveedorRepo.find({
      order: { nombre: 'ASC' },
    });
  }

  findOne(id: number) {
    return this.proveedorRepo.findOneByOrFail({ id });
  }

  async create(dto: CreateProveedorDto) {
    const proveedor = this.proveedorRepo.create({
      ...dto,
      activo: dto.activo ?? true,
    });
    return this.proveedorRepo.save(proveedor);
  }

  async update(id: number, dto: UpdateProveedorDto) {
    await this.proveedorRepo.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: number) {
    await this.proveedorRepo.delete(id);
    return { deleted: true };
  }
}

