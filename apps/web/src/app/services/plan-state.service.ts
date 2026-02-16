import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { PlanRequest, PlanResponse } from '../models/plan.model';

@Injectable({ providedIn: 'root' })
export class PlanStateService {
  private planSubject = new BehaviorSubject<PlanResponse | null>(null);
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private errorSubject = new BehaviorSubject<string | null>(null);
  private lastRequestSubject = new BehaviorSubject<PlanRequest | null>(null);

  plan$ = this.planSubject.asObservable();
  loading$ = this.loadingSubject.asObservable();
  error$ = this.errorSubject.asObservable();
  lastRequest$ = this.lastRequestSubject.asObservable();

  setPlan(plan: PlanResponse): void {
    this.planSubject.next(plan);
    this.errorSubject.next(null);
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

  clear(): void {
    this.planSubject.next(null);
    this.errorSubject.next(null);
    this.loadingSubject.next(false);
  }
}
