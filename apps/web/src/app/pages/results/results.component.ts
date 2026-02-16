import { Component, OnInit } from '@angular/core';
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
import { PlanStateService } from '../../services/plan-state.service';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { AuthDialogComponent } from '../../components/navbar/auth-dialog.component';
import { PlanResponse, ItineraryStop } from '../../models/plan.model';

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
            <div class="timeline-stop">
              <div class="timeline-marker">
                <div class="marker-dot" [class.first]="i === 0">{{ i + 1 }}</div>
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
                    <h3>{{ stop.place.name }}</h3>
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
    }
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
export class ResultsComponent implements OnInit {
  plan: PlanResponse | null = null;
  loading = false;
  regenerating = false;
  saving = false;

  constructor(
    public planState: PlanStateService,
    private api: ApiService,
    public authService: AuthService,
    private snackBar: MatSnackBar,
    private router: Router,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.planState.plan$.subscribe(plan => (this.plan = plan));
    this.planState.loading$.subscribe(loading => (this.loading = loading));

    if (!this.plan && !this.loading) {
      // No plan in state, redirect to form
      this.router.navigate(['/plan']);
    }
  }

  formatCategory(category: string): string {
    return category.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  regenerate(): void {
    const lastRequest = this.planState.lastRequest;
    if (!lastRequest) return;

    this.regenerating = true;
    this.api.generatePlan(lastRequest).subscribe({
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
}
