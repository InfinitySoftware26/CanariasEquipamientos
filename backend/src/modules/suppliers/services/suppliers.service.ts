import { Injectable, Inject, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ISuppliersRepository, SUPPLIERS_REPOSITORY } from '../interfaces/suppliers-repository.interface';
import { Supplier } from '../entities/supplier.entity';
import { CreateSupplierDto } from '../dto/create-supplier.dto';
import { UpdateSupplierDto } from '../dto/update-supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(
    @Inject(SUPPLIERS_REPOSITORY)
    private readonly suppliersRepo: ISuppliersRepository,
  ) {}

  findBySociety(societyId: string, activeOnly?: boolean): Promise<Supplier[]> {
    return this.suppliersRepo.findBySociety(societyId, activeOnly);
  }

  async findById(id: string): Promise<Supplier> {
    const supplier = await this.suppliersRepo.findById(id);
    if (!supplier) throw new NotFoundException(`Proveedor ${id} no encontrado`);
    return supplier;
  }

  async findByIdInSociety(id: string, societyId: string): Promise<Supplier> {
    if (!societyId) throw new ForbiddenException('Seleccioná una sociedad');
    const supplier = await this.suppliersRepo.findById(id, societyId);
    if (!supplier) throw new NotFoundException(`Proveedor ${id} no encontrado`);
    return supplier;
  }

  create(dto: CreateSupplierDto, societyId: string): Promise<Supplier> {
    return this.suppliersRepo.create({ ...dto, societyId, active: true });
  }

  async update(id: string, dto: UpdateSupplierDto, societyId: string): Promise<void> {
    await this.findByIdInSociety(id, societyId);
    if (!await this.suppliersRepo.update(id, societyId, dto)) {
      throw new NotFoundException(`Proveedor ${id} no encontrado`);
    }
  }

  async setActive(id: string, active: boolean, societyId: string): Promise<void> {
    await this.findByIdInSociety(id, societyId);
    if (!await this.suppliersRepo.setActive(id, societyId, active)) {
      throw new NotFoundException(`Proveedor ${id} no encontrado`);
    }
  }
}
