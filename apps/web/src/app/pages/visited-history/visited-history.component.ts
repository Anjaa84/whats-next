import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiService } from '../../services/api.service';
import { PlanStateService } from '../../services/plan-state.service';
import { AuthService } from '../../services/auth.service';

interface VisitedPlaceDisplay {
  placeId: string;
  placeName: string;
  category: string;
  visitedAt: string;
  removing?: boolean;
}

@Component({
  selector: 'app-visited-history',
  standalone: true,
  imports: [
    CommonModule, RouterModule, MatCardModule, MatButtonModule,
    MatIconModule, MatSnackBarModule, MatProgressSpinnerModule,
  ],
  template: `
    <div class="history-page">
      <div class="header">
        <h1>Visit History</h1>
        <p class="subtitle">Places you've been to</p>
      </div>

      @if (loading) {
        <div class="loading-state">
          <mat-spinner diameter="40"></mat-spinner>
        </div>
      } @else if (!authService.isLoggedIn) {
        <div class="empty-state">
          <mat-icon class="empty-icon">lock</mat-icon>
          <h2>Sign in to see your history</h2>
          <p>Your visited places are saved to your account.</p>
        </div>
      } @else if (places.length === 0) {
        <div class="empty-state">
          <mat-icon class="empty-icon">explore</mat-icon>
          <h2>No places visited yet</h2>
          <p>Mark places as visited from your plan to build your history.</p>
          <button mat-raised-button color="primary" routerLink="/plan">Create a plan</button>
        </div>
      } @else {
        <div class="places-list">
          @for (place of places; track place.placeId) {
            <mat-card class="place-card">
              <div class="place-info">
                <h3>{{ place.placeName }}</h3>
                <div class="place-meta">
                  <span class="category-chip">{{ formatCategory(place.category) }}</span>
                  <span class="visit-date">{{ formatDate(place.visitedAt) }}</span>
                </div>
              </div>
              <button mat-icon-button (click)="removePlace(place)"
                [disabled]="place.removing"
                matTooltip="Remove from history">
                @if (place.removing) {
                  <mat-spinner diameter="20"></mat-spinner>
                } @else {
                  <mat-icon>delete_outline</mat-icon>
                }
              </button>
            </mat-card>
          }
        </div>
      }

      <div class="actions">
        <button mat-stroked-button routerLink="/results">
          <mat-icon>arrow_back</mat-icon>
          Back to plan
        </button>
      </div>
    </div>
  `,
  styles: [`
    .history-page { padding: 16px 0; }

    .header {
      margin-bottom: 24px;
      h1 { margin: 0 0 4px; font-size: 1.5rem; color: #1565c0; }
      .subtitle { color: #9e9e9e; margin: 0; }
    }

    .loading-state, .empty-state {
      text-align: center; padding: 48px 0;
      .empty-icon { font-size: 56px; width: 56px; height: 56px; color: #bdbdbd; }
      h2 { color: #616161; }
      p { color: #9e9e9e; margin-bottom: 16px; }
    }

    .places-list { display: flex; flex-direction: column; gap: 8px; }

    .place-card {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px 16px;
    }
    .place-info {
      h3 { margin: 0 0 4px; font-size: 1rem; }
    }
    .place-meta {
      display: flex; align-items: center; gap: 8px;
    }
    .category-chip {
      background: #e8eaf6; color: #3949ab; padding: 2px 8px;
      border-radius: 12px; font-size: 11px; font-weight: 500;
    }
    .visit-date {
      color: #9e9e9e; font-size: 12px;
    }

    .actions {
      margin-top: 24px; display: flex; justify-content: center;
      button { display: flex; align-items: center; gap: 4px; }
    }
  `],
})
export class VisitedHistoryComponent implements OnInit {
  places: VisitedPlaceDisplay[] = [];
  loading = false;

  constructor(
    private api: ApiService,
    private planState: PlanStateService,
    public authService: AuthService,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    if (this.authService.isLoggedIn) {
      this.loadPlaces();
    }
  }

  formatCategory(category: string): string {
    return category.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  }

  removePlace(place: VisitedPlaceDisplay): void {
    place.removing = true;
    this.api.removeVisitedPlace(place.placeId).subscribe({
      next: () => {
        this.places = this.places.filter(p => p.placeId !== place.placeId);
        this.planState.removeVisitedPlaceId(place.placeId);
        this.snackBar.open(`${place.placeName} removed from history`, 'OK', { duration: 2000 });
      },
      error: () => {
        place.removing = false;
        this.snackBar.open('Failed to remove place', 'OK', { duration: 3000 });
      },
    });
  }

  private loadPlaces(): void {
    this.loading = true;
    this.api.getVisitedPlaces().subscribe({
      next: (res) => {
        this.places = res.places.map(p => ({ ...p, removing: false }));
        this.planState.setVisitedPlaceIds(res.places.map(p => p.placeId));
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.snackBar.open('Failed to load history', 'OK', { duration: 3000 });
      },
    });
  }
}
