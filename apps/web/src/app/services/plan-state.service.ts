import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { PlanRequest, PlanResponse } from '../models/plan.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class PlanStateService {
  private planSubject = new BehaviorSubject<PlanResponse | null>(null);
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private errorSubject = new BehaviorSubject<string | null>(null);
  private lastRequestSubject = new BehaviorSubject<PlanRequest | null>(null);
  private visitedPlaceIdsSubject = new BehaviorSubject<string[]>([]);
  private activeStopIndexSubject = new BehaviorSubject<number | null>(null);
  private visitedStopIndicesSubject = new BehaviorSubject<Set<number>>(new Set());

  plan$ = this.planSubject.asObservable();
  loading$ = this.loadingSubject.asObservable();
  error$ = this.errorSubject.asObservable();
  lastRequest$ = this.lastRequestSubject.asObservable();
  visitedPlaceIds$ = this.visitedPlaceIdsSubject.asObservable();
  activeStopIndex$ = this.activeStopIndexSubject.asObservable();
  visitedStopIndices$ = this.visitedStopIndicesSubject.asObservable();

  setPlan(plan: PlanResponse): void {
    this.planSubject.next(plan);
    this.errorSubject.next(null);
    // Reset trip state on new plan
    this.activeStopIndexSubject.next(null);
    this.visitedStopIndicesSubject.next(new Set());
  }

  setLoading(loading: boolean): void {
    this.loadingSubject.next(loading);
  }

  setError(error: string): void {
    this.errorSubject.next(error);
    this.planSubject.next(null);
  }

  setLastRequest(request: PlanRequest): void {
    this.lastRequestSubject.next(request);
  }

  get currentPlan(): PlanResponse | null {
    return this.planSubject.value;
  }

  get lastRequest(): PlanRequest | null {
    return this.lastRequestSubject.value;
  }

  get activeStopIndex(): number | null {
    return this.activeStopIndexSubject.value;
  }

  get visitedStopIndices(): Set<number> {
    return this.visitedStopIndicesSubject.value;
  }

  get visitedPlaceIds(): string[] {
    return this.visitedPlaceIdsSubject.value;
  }

  setActiveStop(index: number | null): void {
    this.activeStopIndexSubject.next(index);
  }

  markStopVisited(index: number): void {
    const current = new Set(this.visitedStopIndicesSubject.value);
    current.add(index);
    this.visitedStopIndicesSubject.next(current);
  }

  setVisitedPlaceIds(ids: string[]): void {
    this.visitedPlaceIdsSubject.next(ids);
  }

  addVisitedPlaceId(id: string): void {
    const current = this.visitedPlaceIdsSubject.value;
    if (!current.includes(id)) {
      this.visitedPlaceIdsSubject.next([...current, id]);
    }
  }

  removeVisitedPlaceId(id: string): void {
    this.visitedPlaceIdsSubject.next(this.visitedPlaceIdsSubject.value.filter(i => i !== id));
  }

  getRemainingTimeMin(): number {
    const plan = this.currentPlan;
    const activeIdx = this.activeStopIndex;
    if (!plan || activeIdx === null || plan.stops.length === 0) return 130;

    const originalStartMin = this.timeToMin(plan.stops[0].arriveTime);
    const currentStopArrival = this.timeToMin(plan.stops[activeIdx].arriveTime);
    const elapsed = currentStopArrival - originalStartMin;
    return Math.max(30, 130 - elapsed);
  }

  private timeToMin(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  }

  clear(): void {
    this.planSubject.next(null);
    this.errorSubject.next(null);
    this.loadingSubject.next(false);
    this.activeStopIndexSubject.next(null);
    this.visitedStopIndicesSubject.next(new Set());
  }
}
