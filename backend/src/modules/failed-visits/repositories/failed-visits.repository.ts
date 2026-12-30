import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { FailedVisit } from '../entities/failed-visit.entity';
import { IFailedVisitsRepository } from '../interfaces/failed-visits-repository.interface';

@Injectable()
export class FailedVisitsRepository implements IFailedVisitsRepository {
  constructor(@InjectRepository(FailedVisit) private readonly repo: Repository<FailedVisit>) {}

  async create(
    data: Partial<FailedVisit>,
    manager?: EntityManager,
  ): Promise<FailedVisit> {
    const repo = manager ? manager.getRepository(FailedVisit) : this.repo;
    return repo.save(repo.create(data));
  }

  findById(id: string): Promise<FailedVisit | null> {
    return this.repo.findOne({ where: { failedVisitId: id } });
  }

  findByRouteSheetItem(routeSheetItemId: string): Promise<FailedVisit[]> {
    return this.repo.find({ where: { routeSheetItemId }, order: { attemptNumber: 'ASC' } });
  }

  findBySociety(societyId: string): Promise<FailedVisit[]> {
    return this.repo.find({ where: { societyId }, order: { createdAt: 'DESC' } });
  }

  countByRouteSheetItem(
    routeSheetItemId: string,
    manager?: EntityManager,
  ): Promise<number> {
    const repo = manager ? manager.getRepository(FailedVisit) : this.repo;
    return repo.count({ where: { routeSheetItemId } });
  }

  async updateReschedule(id: string, rescheduledDate: string): Promise<void> {
    await this.repo.update({ failedVisitId: id }, { rescheduledDate: rescheduledDate as unknown as Date });
  }
}
