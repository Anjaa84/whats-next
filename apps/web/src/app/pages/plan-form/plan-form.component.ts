import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ApiService } from '../../services/api.service';
import { PlanStateService } from '../../services/plan-state.service';
import {
  Neighborhood,
  Vibe,
  WalkingBudget,
  PlanRequest,
} from '../../models/plan.model';

@Component({
  selector: 'app-plan-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatButtonToggleModule,
    MatProgressBarModule,
  ],
  template: `
    <div class="plan-form-page">
      <h1>Plan your next 2 hours</h1>
      <p class="subtitle">
        Choose your neighborhood, vibe, and walking preference.
      </p>

      <mat-card class="form-card">
        <mat-card-content>
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Neighborhood</mat-label>
            <mat-select [(ngModel)]="neighborhood">
              @for (n of neighborhoods; track n) {
                <mat-option [value]="n">{{ n }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <div class="section">
            <label class="section-label">Vibe</label>
            <mat-button-toggle-group
              [(ngModel)]="vibe"
              class="full-width vibe-group"
            >
              @for (v of vibes; track v.value) {
                <mat-button-toggle [value]="v.value">
                  <mat-icon>{{ v.icon }}</mat-icon>
                  {{ v.value }}
                </mat-button-toggle>
              }
            </mat-button-toggle-group>
          </div>

          <div class="section">
            <label class="section-label">Max total walking time</label>
            <mat-button-toggle-group
              [(ngModel)]="walkingBudget"
              class="full-width"
            >
              @for (w of walkingOptions; track w) {
                <mat-button-toggle [value]="w">{{ w }} min</mat-button-toggle>
              }
            </mat-button-toggle-group>
          </div>

          <div class="section">
            <label class="section-label">Start time</label>
            <div class="time-display">
              <mat-icon>schedule</mat-icon>
              <span>{{ startTime }}</span>
              <span class="time-note">(your current local time)</span>
            </div>
          </div>

          @if (error) {
            <div class="error-msg">{{ error }}</div>
          }

          <button
            mat-raised-button
            color="primary"
            class="full-width submit-btn"
            (click)="generatePlan()"
            [disabled]="loading"
          >
            @if (loading) {
              <span class="loading-text"
                >Generating plan<span class="dots"></span
              ></span>
            } @else {
              Generate my plan
            }
          </button>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .plan-form-page {
        padding: 40px 20px;
        min-height: 100vh;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      }
      h1 {
        text-align: center;
        color: white;
        font-size: 2.5rem;
        font-weight: 700;
        margin-bottom: 12px;
        letter-spacing: -0.5px;
      }
      .subtitle {
        text-align: center;
        color: rgba(255, 255, 255, 0.9);
        margin-bottom: 40px;
        font-size: 1.1rem;
        font-weight: 300;
      }
      .form-card {
        max-width: 520px;
        margin: 0 auto;
        border-radius: 16px;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        overflow: hidden;
      }
      mat-card-content {
        padding: 40px !important;
        background: white;
      }
      .full-width {
        width: 100%;
      }
      .section {
        margin: 28px 0;
      }
      .section-label {
        display: block;
        font-size: 13px;
        font-weight: 600;
        margin-bottom: 12px;
        color: #2c3e50;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .vibe-group {
        display: flex;
        gap: 8px;
      }
      .vibe-group mat-button-toggle {
        flex: 1;
        border-radius: 12px !important;
        border: 2px solid #e0e0e0 !important;
        transition: all 0.3s ease;
        font-weight: 500;
        mat-icon {
          margin-right: 6px;
          font-size: 18px;
          width: 18px;
          height: 18px;
        }
        &:hover {
          border-color: #667eea !important;
          background-color: rgba(102, 126, 234, 0.05) !important;
        }
      }
      .vibe-group mat-button-toggle.mat-mdc-button-toggle-checked {
        background-color: #667eea !important;
        color: white !important;
        border-color: #667eea !important;
        mat-icon {
          color: white;
        }
      }
      mat-button-toggle-group {
        border-radius: 12px !important;
        border: 2px solid #e0e0e0 !important;
        background-color: #fafafa;
        gap: 8px;
        mat-button-toggle {
          border-radius: 10px !important;
          border: 2px solid #e0e0e0 !important;
          font-weight: 500;
          transition: all 0.3s ease;
          background-color: white;
          flex: 1;
          &:hover {
            border-color: #667eea !important;
            background-color: rgba(102, 126, 234, 0.08) !important;
          }
        }
        mat-button-toggle.mat-mdc-button-toggle-checked {
          background-color: #667eea !important;
          color: white !important;
          border-color: #667eea !important;
        }
      }
      .time-display {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 16px 18px;
        background: linear-gradient(
          135deg,
          rgba(102, 126, 234, 0.1) 0%,
          rgba(118, 75, 162, 0.1) 100%
        );
        border-radius: 12px;
        border: 1px solid rgba(102, 126, 234, 0.2);
        mat-icon {
          color: #667eea;
          font-size: 24px;
          width: 24px;
          height: 24px;
        }
        span {
          font-size: 1.15rem;
          font-weight: 600;
          color: #2c3e50;
        }
        .time-note {
          font-size: 12px;
          color: #7f8c8d;
          font-weight: 400;
          margin-left: auto;
        }
      }
      mat-form-field {
        ::ng-deep {
          .mat-mdc-form-field-focus-overlay {
            background-color: rgba(102, 126, 234, 0.05) !important;
          }
        }
      }
      .submit-btn {
        margin-top: 32px;
        padding: 14px 28px;
        font-size: 1rem;
        font-weight: 600;
        color: white !important;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        background: linear-gradient(
          135deg,
          #667eea 0%,
          #764ba2 100%
        ) !important;
        border-radius: 12px;
        height: 48px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        transition: all 0.3s ease;
        box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
        &:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
        }
        &:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
      }
      .loading-text {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .dots {
        display: inline-block;
        animation: blink 1.4s infinite;
        &::after {
          content: '.';
        }
      }
      .dots::after {
        animation: dots 1.4s steps(4, end) infinite;
      }
      @keyframes blink {
        0%,
        20% {
          content: '';
        }
        40% {
          content: '.';
        }
        60% {
          content: '..';
        }
        80%,
        100% {
          content: '...';
        }
      }
      @keyframes dots {
        0%,
        20% {
          content: '';
        }
        40% {
          content: '.';
        }
        60% {
          content: '..';
        }
        80%,
        100% {
          content: '...';
        }
      }
      .error-msg {
        background: #ffebee;
        color: #c62828;
        padding: 12px 16px;
        border-radius: 8px;
        margin-top: 16px;
        font-size: 13px;
        border-left: 4px solid #c62828;
        font-weight: 500;
      }
    `,
  ],
})
export class PlanFormComponent {
  neighborhoods: Neighborhood[] = [
    'Copenhagen Center',
    'Nørrebro',
    'Vesterbro',
    'Østerbro',
    'Frederiksberg',
  ];
  vibes: { value: Vibe; icon: string }[] = [
    { value: 'Relaxed', icon: 'self_improvement' },
    { value: 'Explore', icon: 'explore' },
    { value: 'Food-first', icon: 'restaurant' },
  ];
  walkingOptions: WalkingBudget[] = [15, 30, 45];

  neighborhood: Neighborhood = 'Copenhagen Center';
  vibe: Vibe = 'Explore';
  walkingBudget: WalkingBudget = 30;
  startTime: string;
  loading = false;
  error = '';

  constructor(
    private api: ApiService,
    private planState: PlanStateService,
    private router: Router,
  ) {
    const now = new Date();
    this.startTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  }

  generatePlan(): void {
    this.loading = true;
    this.error = '';

    const request: PlanRequest = {
      neighborhood: this.neighborhood,
      vibe: this.vibe,
      walkingBudget: this.walkingBudget,
      startTime: this.startTime,
    };

    this.planState.setLastRequest(request);
    this.planState.setLoading(true);

    this.api.generatePlan(request).subscribe({
      next: (plan) => {
        this.planState.setPlan(plan);
        this.planState.setLoading(false);
        this.loading = false;
        this.router.navigate(['/results']);
      },
      error: (err) => {
        this.error = 'Failed to generate plan. Please try again.';
        this.planState.setError(this.error);
        this.planState.setLoading(false);
        this.loading = false;
        console.error('Plan generation failed:', err);
      },
    });
  }
}
