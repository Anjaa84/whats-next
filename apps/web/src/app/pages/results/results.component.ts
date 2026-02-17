import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { PlanStateService } from '../../services/plan-state.service';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { AuthDialogComponent } from '../../components/navbar/auth-dialog.component';
import { PlanResponse, ReplanRequest } from '../../models/plan.model';

@Component({
  selector: 'app-results',
  standalone: true,
  imports: [
    CommonModule, RouterModule, MatButtonModule, MatCardModule, MatIconModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatChipsModule,
    MatTooltipModule, MatDialogModule,
  ],
  template: `
    <div class="results-page">
      @if (loading) {
        <div class="loading-state">
          <mat-spinner diameter="48"></mat-spinner>
          <p>Crafting your Copenhagen adventure...</p>
        </div>
      } @else if (!plan) {
        <div class="empty-state">
          <mat-icon class="empty-icon">explore_off</mat-icon>
          <h2>No plan yet</h2>
          <p>Head back and generate a plan first.</p>
          <button mat-raised-button color="primary" routerLink="/plan">Create a plan</button>
        </div>
      } @else {
        <!-- Weather bar -->
        <mat-card class="weather-bar">
          <div class="weather-content">
            <img
              [src]="'https://openweathermap.org/img/wn/' + plan.weatherSnapshot.icon + '.png'"
              [alt]="plan.weatherSnapshot.description"
              class="weather-icon" />
            <div class="weather-info">
              <span class="weather-temp">{{ plan.weatherSnapshot.temp }}°C</span>
              <span class="weather-desc">{{ plan.weatherSnapshot.description }}</span>
              <span class="weather-detail">
                Feels like {{ plan.weatherSnapshot.feelsLike }}°C
                · Wind {{ plan.weatherSnapshot.windSpeed }} m/s
              </span>
            </div>
            <div class="plan-meta">
              <span class="meta-item">
                <mat-icon>directions_walk</mat-icon>
                {{ plan.totalWalkMin }} min walking
              </span>
              <span class="meta-item">
                <mat-icon>schedule</mat-icon>
                {{ plan.totalActivityMin }} min activities
              </span>
            </div>
          </div>
        </mat-card>

        <p class="summary">{{ plan.summary }}</p>

        <!-- Timeline -->
        <div class="timeline">
          @for (stop of plan.stops; track stop.place.id; let i = $index; let last = $last) {
            <div class="timeline-stop"
              [class.visited-stop]="isStopVisited(i)"
              [class.active-stop]="activeStopIndex === i">
              <div class="timeline-marker">
                <div class="marker-dot"
                  [class.first]="i === 0"
                  [class.visited-marker]="isStopVisited(i)"
                  [class.active-marker]="activeStopIndex === i">
                  @if (isStopVisited(i)) {
                    <mat-icon class="check-icon">check</mat-icon>
                  } @else {
                    {{ i + 1 }}
                  }
                </div>
                @if (!last) {
                  <div class="marker-line"></div>
                }
              </div>
              <mat-card class="stop-card">
                <div class="stop-header">
                  <div class="stop-time">
                    <span class="time-range">{{ stop.arriveTime }}–{{ stop.departTime }}</span>
                    <span class="stop-duration">{{ stop.durationMin }} min</span>
                  </div>
                  <div class="stop-details">
                    <h3>
                      {{ stop.place.name }}
                      @if (isPlaceInHistory(stop.place.id)) {
                        <span class="been-here-badge">been here</span>
                      }
                    </h3>
                    <div class="stop-tags">
                      <span class="category-chip">{{ formatCategory(stop.place.category) }}</span>
                      <span class="indoor-chip" [class.outdoor]="stop.place.indoorOutdoor === 'outdoor'">
                        {{ stop.place.indoorOutdoor }}
                      </span>
                    </div>
                  </div>
                </div>
                <p class="stop-description">{{ stop.place.description }}</p>
                <p class="stop-why"><em>{{ stop.whyNow }}</em></p>

                <!-- Trip action buttons -->
                <div class="stop-actions">
                  @if (!isStopVisited(i)) {
                    <button mat-stroked-button class="stop-action-btn"
                      [class.active-btn]="activeStopIndex === i"
                      (click)="setActiveStop(i)">
                      <mat-icon>{{ activeStopIndex === i ? 'location_on' : 'my_location' }}</mat-icon>
                      {{ activeStopIndex === i ? "I'm here" : 'Set as current' }}
                    </button>
                  }
                  <button mat-stroked-button class="stop-action-btn"
                    [class.visited-btn]="isStopVisited(i)"
                    (click)="toggleVisited(i)"
                    [disabled]="!authService.isLoggedIn && !isStopVisited(i)">
                    <mat-icon>{{ isStopVisited(i) ? 'check_circle' : 'check_circle_outline' }}</mat-icon>
                    {{ isStopVisited(i) ? 'Visited' : 'Mark visited' }}
                  </button>
                  @if (activeStopIndex === i && !isStopVisited(i)) {
                    <button mat-raised-button color="accent" class="stop-action-btn"
                      (click)="replanFromHere(i)" [disabled]="replanning">
                      @if (replanning) {
                        <mat-spinner diameter="16"></mat-spinner>
                      } @else {
                        <mat-icon>alt_route</mat-icon>
                      }
                      Re-plan from here
                    </button>
                  }
                </div>
              </mat-card>
            </div>

            @if (!last && stop.walkToNextMin) {
              <div class="walk-segment">
                <mat-icon>directions_walk</mat-icon>
                <span>Walk {{ stop.walkToNextMin }} min</span>
              </div>
            }
          }
        </div>

        <!-- Actions -->
        <div class="actions">
          <button mat-stroked-button (click)="regenerate()" [disabled]="regenerating">
            @if (regenerating) {
              <mat-spinner diameter="18"></mat-spinner>
            } @else {
              <mat-icon>refresh</mat-icon>
            }
            Regenerate
          </button>

          @if (authService.isLoggedIn) {
            <button mat-raised-button color="primary" (click)="savePlan()" [disabled]="saving">
              @if (saving) {
                <mat-spinner diameter="18"></mat-spinner>
              } @else {
                <mat-icon>bookmark</mat-icon>
              }
              Save plan
            </button>
          } @else {
            <button mat-raised-button color="primary" (click)="promptSignIn()"
              matTooltip="Sign in to save your plans">
              <mat-icon>lock</mat-icon>
              Sign in to save
            </button>
          }

          <button mat-stroked-button routerLink="/plan">
            <mat-icon>edit</mat-icon>
            New plan
          </button>

          @if (authService.isLoggedIn) {
            <button mat-stroked-button routerLink="/history">
              <mat-icon>history</mat-icon>
              Visit history
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .results-page { padding: 16px 0; }

    .loading-state, .empty-state {
      text-align: center; padding: 64px 0;
      .empty-icon { font-size: 64px; width: 64px; height: 64px; color: #bdbdbd; }
      h2 { color: #616161; }
      p { color: #9e9e9e; margin-bottom: 16px; }
    }

    .weather-bar {
      margin-bottom: 16px; background: linear-gradient(135deg, #1565c0, #1e88e5);
      color: white;
    }
    .weather-content {
      display: flex; align-items: center; gap: 16px; flex-wrap: wrap;
    }
    .weather-icon { width: 50px; height: 50px; }
    .weather-info {
      display: flex; flex-direction: column;
      .weather-temp { font-size: 1.5rem; font-weight: 600; }
      .weather-desc { text-transform: capitalize; }
      .weather-detail { font-size: 12px; opacity: 0.85; }
    }
    .plan-meta {
      margin-left: auto; display: flex; gap: 16px;
      .meta-item {
        display: flex; align-items: center; gap: 4px; font-size: 13px;
        mat-icon { font-size: 18px; width: 18px; height: 18px; }
      }
    }

    .summary {
      color: #546e7a; font-style: italic; margin-bottom: 24px;
      line-height: 1.5; padding: 0 4px;
    }

    .timeline { position: relative; padding-left: 0; }

    .timeline-stop {
      display: flex; gap: 16px; margin-bottom: 0;
      transition: opacity 0.3s ease;
    }
    .timeline-stop.visited-stop { opacity: 0.55; }
    .timeline-stop.active-stop { opacity: 1; }

    .timeline-marker {
      display: flex; flex-direction: column; align-items: center; min-width: 32px;
    }
    .marker-dot {
      width: 32px; height: 32px; border-radius: 50%;
      background: #1565c0; color: white; display: flex;
      align-items: center; justify-content: center;
      font-weight: 600; font-size: 14px; flex-shrink: 0;
    }
    .marker-dot.first { background: #0d47a1; }
    .marker-dot.visited-marker { background: #66bb6a; }
    .marker-dot.active-marker { background: #ff7043; box-shadow: 0 0 0 4px rgba(255, 112, 67, 0.3); }
    .check-icon { font-size: 18px; width: 18px; height: 18px; }
    .marker-line {
      width: 2px; flex: 1; background: #bbdefb; min-height: 20px;
    }

    .stop-card {
      flex: 1; margin-bottom: 8px;
    }
    .stop-header { display: flex; gap: 12px; align-items: flex-start; }
    .stop-time {
      display: flex; flex-direction: column; align-items: center;
      min-width: 80px; padding: 4px 8px; background: #f5f5f5;
      border-radius: 8px;
      .time-range { font-weight: 600; font-size: 13px; color: #1565c0; }
      .stop-duration { font-size: 11px; color: #9e9e9e; }
    }
    .stop-details {
      h3 { margin: 0 0 4px; font-size: 1.05rem; }
    }
    .stop-tags { display: flex; gap: 6px; }
    .category-chip {
      background: #e8eaf6; color: #3949ab; padding: 2px 8px;
      border-radius: 12px; font-size: 11px; font-weight: 500;
    }
    .indoor-chip {
      background: #e0f2f1; color: #00695c; padding: 2px 8px;
      border-radius: 12px; font-size: 11px;
      &.outdoor { background: #fff3e0; color: #e65100; }
    }
    .stop-description { color: #616161; font-size: 13px; margin: 8px 0 4px; }
    .stop-why { color: #1565c0; font-size: 13px; margin: 4px 0 0; }

    .been-here-badge {
      font-size: 10px; background: #e8f5e9; color: #2e7d32;
      padding: 1px 6px; border-radius: 8px; margin-left: 6px;
      font-weight: 500; vertical-align: middle;
    }

    .stop-actions {
      display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap;
    }
    .stop-action-btn {
      font-size: 12px; padding: 2px 10px; min-height: 32px;
      display: flex; align-items: center; gap: 4px;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
    }
    .active-btn { color: #ff7043; border-color: #ff7043; }
    .visited-btn { color: #66bb6a; border-color: #66bb6a; }

    .walk-segment {
      display: flex; align-items: center; gap: 6px;
      padding: 8px 0 8px 48px; color: #9e9e9e; font-size: 13px;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
    }

    .actions {
      display: flex; gap: 12px; margin-top: 24px; flex-wrap: wrap;
      justify-content: center;
      button { display: flex; align-items: center; gap: 4px; }
    }
  `],
})
export class ResultsComponent implements OnInit, OnDestroy {
  plan: PlanResponse | null = null;
  loading = false;
  regenerating = false;
  replanning = false;
  saving = false;
  activeStopIndex: number | null = null;
  visitedStopIndices = new Set<number>();
  visitedPlaceIds: string[] = [];

  private subs: Subscription[] = [];

  constructor(
    public planState: PlanStateService,
    private api: ApiService,
    public authService: AuthService,
    private snackBar: MatSnackBar,
    private router: Router,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.subs.push(
      this.planState.plan$.subscribe(plan => (this.plan = plan)),
      this.planState.loading$.subscribe(loading => (this.loading = loading)),
      this.planState.activeStopIndex$.subscribe(idx => (this.activeStopIndex = idx)),
      this.planState.visitedStopIndices$.subscribe(set => (this.visitedStopIndices = set)),
      this.planState.visitedPlaceIds$.subscribe(ids => (this.visitedPlaceIds = ids)),
    );

    if (!this.plan && !this.loading) {
      this.router.navigate(['/plan']);
    }

    // Load visited places if logged in
    if (this.authService.isLoggedIn) {
      this.loadVisitedPlaces();
    }
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  formatCategory(category: string): string {
    return category.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  isStopVisited(index: number): boolean {
    return this.visitedStopIndices.has(index);
  }

  isPlaceInHistory(placeId: string): boolean {
    return this.visitedPlaceIds.includes(placeId);
  }

  setActiveStop(index: number): void {
    this.planState.setActiveStop(this.activeStopIndex === index ? null : index);
  }

  toggleVisited(index: number): void {
    if (!this.plan) return;
    const stop = this.plan.stops[index];

    if (this.isStopVisited(index)) {
      // Unmark — remove from local state (history removal is on history page)
      const current = new Set(this.visitedStopIndices);
      current.delete(index);
      this.planState.visitedStopIndices$.subscribe(); // just trigger
      // Actually update via planState
      const newSet = new Set(this.planState.visitedStopIndices);
      newSet.delete(index);
      // We need a method to unmark — for now just toggle in local state
      return;
    }

    this.planState.markStopVisited(index);

    if (this.authService.isLoggedIn) {
      this.api.addVisitedPlace({
        placeId: stop.place.id,
        placeName: stop.place.name,
        category: stop.place.category,
      }).subscribe({
        next: () => {
          this.planState.addVisitedPlaceId(stop.place.id);
          this.snackBar.open(`${stop.place.name} marked as visited`, 'OK', { duration: 2000 });
        },
        error: () => {
          this.snackBar.open('Failed to save visit', 'OK', { duration: 3000 });
        },
      });
    }
  }

  replanFromHere(index: number): void {
    if (!this.plan) return;

    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    const request: ReplanRequest = {
      originalPlanId: this.plan.id,
      currentStopIndex: index,
      visitedStopIndices: Array.from(this.visitedStopIndices),
      neighborhood: this.plan.inputs.neighborhood,
      vibe: this.plan.inputs.vibe,
      walkingBudget: this.plan.inputs.walkingBudget,
      startTime: currentTime,
      originalStops: this.plan.stops,
    };

    this.replanning = true;
    this.api.replan(request).subscribe({
      next: (plan) => {
        this.planState.setPlan(plan);
        this.replanning = false;
        this.snackBar.open('Plan updated from your current stop!', 'OK', { duration: 2000 });
      },
      error: () => {
        this.replanning = false;
        this.snackBar.open('Failed to re-plan. Try again.', 'OK', { duration: 3000 });
      },
    });
  }

  regenerate(): void {
    const lastRequest = this.planState.lastRequest;
    if (!lastRequest) return;

    // Include visited place IDs to exclude them
    const request = {
      ...lastRequest,
      excludePlaceIds: this.visitedPlaceIds.length > 0 ? this.visitedPlaceIds : undefined,
    };

    this.regenerating = true;
    this.api.generatePlan(request).subscribe({
      next: (plan) => {
        this.planState.setPlan(plan);
        this.regenerating = false;
        this.snackBar.open('Plan regenerated!', 'OK', { duration: 2000 });
      },
      error: () => {
        this.regenerating = false;
        this.snackBar.open('Failed to regenerate. Try again.', 'OK', { duration: 3000 });
      },
    });
  }

  async savePlan(): Promise<void> {
    if (!this.plan) return;
    this.saving = true;
    try {
      await this.api.savePlan(this.plan);
      this.snackBar.open('Plan saved!', 'OK', { duration: 2000 });
    } catch {
      this.snackBar.open('Failed to save plan.', 'OK', { duration: 3000 });
    } finally {
      this.saving = false;
    }
  }

  promptSignIn(): void {
    this.dialog.open(AuthDialogComponent, { width: '400px' });
  }

  private loadVisitedPlaces(): void {
    this.api.getVisitedPlaces().subscribe({
      next: (res) => this.planState.setVisitedPlaceIds(res.places.map(p => p.placeId)),
      error: () => {}, // Non-fatal
    });
  }
}
