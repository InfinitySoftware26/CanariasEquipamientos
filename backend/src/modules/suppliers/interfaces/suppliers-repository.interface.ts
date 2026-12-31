import { Supplier } from '../entities/supplier.entity';

export interface ISuppliersRepository {
  create(data: Partial<Supplier>): Promise<Supplier>;
  findById(id: string, societyId?: string): Promise<Supplier | null>;
  findBySociety(societyId: string, activeOnly?: boolean): Promise<Supplier[]>;
  update(id: string, societyId: string, data: Partial<Supplier>): Promise<boolean>;
  setActive(id: string, societyId: string, active: boolean): Promise<boolean>;
}

export const SUPPLIERS_REPOSITORY = 'ISuppliersRepository';
