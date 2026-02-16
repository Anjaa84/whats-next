import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterModule, MatButtonModule, MatCardModule, MatIconModule],
  template: `
    <div class="landing">
      <div class="hero">
        <h1>RightNow Denmark</h1>
        <p class="subtitle">Your perfect 2-hour Copenhagen micro-itinerary, right now.</p>
        <p class="description">
          Tell us where you are in Copenhagen and what you're in the mood for.
          We'll generate a walking-friendly plan of 3-5 stops based on the current
          weather, what's open, and your vibe.
        </p>
        <button mat-raised-button color="primary" routerLink="/plan" class="cta-btn">
          Create my 2-hour plan
        </button>
      </div>

      <div class="features">
        <mat-card class="feature-card">
          <mat-card-content>
            <mat-icon class="feature-icon">wb_sunny</mat-icon>
            <h3>Weather-Aware</h3>
            <p>Rainy? We'll pick cozy indoor spots. Sunny? Time for canal walks and viewpoints.</p>
          </mat-card-content>
        </mat-card>

        <mat-card class="feature-card">
          <mat-card-content>
            <mat-icon class="feature-icon">schedule</mat-icon>
            <h3>Time-Smart</h3>
            <p>Only shows places that are open right now, with realistic time estimates.</p>
          </mat-card-content>
        </mat-card>

        <mat-card class="feature-card">
          <mat-card-content>
            <mat-icon class="feature-icon">directions_walk</mat-icon>
            <h3>Walking-Friendly</h3>
            <p>Stops ordered to minimize walking. You choose your budget: 15, 30, or 45 minutes total.</p>
          </mat-card-content>
        </mat-card>
      </div>

      <div class="neighborhoods">
        <h2>Explore Copenhagen's neighborhoods</h2>
        <div class="neighborhood-chips">
          @for (n of neighborhoods; track n) {
            <span class="chip">{{ n }}</span>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .landing { text-align: center; padding: 40px 0; }
    .hero {
      margin-bottom: 48px;
      h1 {
        font-size: 2.5rem; font-weight: 700; margin-bottom: 8px;
        color: #1a237e;
      }
      .subtitle {
        font-size: 1.2rem; color: #546e7a; margin-bottom: 16px;
      }
      .description {
        max-width: 550px; margin: 0 auto 24px; color: #616161;
        line-height: 1.6;
      }
    }
    .cta-btn {
      font-size: 1.1rem; padding: 8px 32px; border-radius: 28px;
    }
    .features {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px; margin-bottom: 48px;
    }
    .feature-card {
      text-align: center; padding: 16px;
      .feature-icon { font-size: 40px; width: 40px; height: 40px; color: #1565c0; margin-bottom: 8px; }
      h3 { margin: 8px 0 4px; }
      p { color: #757575; font-size: 14px; }
    }
    .neighborhoods {
      h2 { margin-bottom: 16px; color: #37474f; }
    }
    .neighborhood-chips {
      display: flex; flex-wrap: wrap; justify-content: center; gap: 8px;
    }
    .chip {
      background: #e3f2fd; color: #1565c0; padding: 8px 16px;
      border-radius: 20px; font-size: 14px; font-weight: 500;
    }
  `],
})
export class LandingComponent {
  neighborhoods = ['Copenhagen Center', 'Nørrebro', 'Vesterbro', 'Østerbro', 'Frederiksberg'];
}
