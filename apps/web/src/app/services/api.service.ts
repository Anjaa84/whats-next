import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PlanRequest, PlanResponse, WeatherSnapshot } from '../models/plan.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private baseUrl = environment.apiUrl;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
  ) {}

  getWeather(): Observable<WeatherSnapshot> {
    return this.http.get<WeatherSnapshot>(`${this.baseUrl}/weather`);
  }

  generatePlan(request: PlanRequest): Observable<PlanResponse> {
    return this.http.post<PlanResponse>(`${this.baseUrl}/plan`, request);
  }

  async savePlan(plan: PlanResponse): Promise<{ id: string; message: string }> {
    const token = await this.authService.getIdToken();
    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
    return this.http
      .post<{ id: string; message: string }>(`${this.baseUrl}/plan/save`, plan, { headers })
      .toPromise() as Promise<{ id: string; message: string }>;
  }
}
