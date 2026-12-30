import { FailedVisit } from '../entities/failed-visit.entity';
import { EntityManager } from 'typeorm';

export interface IFailedVisitsRepository {
  create(
    data: Partial<FailedVisit>,
    manager?: EntityManager,
  ): Promise<FailedVisit>;
  findById(id: string): Promise<FailedVisit | null>;
  findByRouteSheetItem(routeSheetItemId: string): Promise<FailedVisit[]>;
  findBySociety(societyId: string): Promise<FailedVisit[]>;
  countByRouteSheetItem(
    routeSheetItemId: string,
    manager?: EntityManager,
  ): Promise<number>;
  updateReschedule(id: string, rescheduledDate: string): Promise<void>;
}

export const FAILED_VISITS_REPOSITORY = 'IFailedVisitsRepository';
