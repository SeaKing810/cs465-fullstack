import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { User } from '../models/user';
import { AuthResponse } from '../models/auth-response';
import { Trip } from '../models/trip';

@Injectable({ providedIn: 'root' })
export class TripDataService {
  readonly url = 'http://localhost:3000/api/trips';
  notice = '';
  highlightedCode = '';
  constructor(private http: HttpClient) {}
  login(user: User, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('http://localhost:3000/api/login', { email: user.email, password });
  }
  register(user: User, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('http://localhost:3000/api/register', { ...user, password });
  }
  getTrips(): Observable<Trip[]> {
    return this.http.get<Trip[]>(this.url).pipe(map(trips => trips.map(trip => new Trip(trip))));
  }
  getTrip(code: string): Observable<Trip> {
    return this.http.get<Trip[]>(`${this.url}/${encodeURIComponent(code)}`).pipe(map(trips => {
      if (!trips.length) throw new Error('Trip not found.');
      return new Trip(trips[0]);
    }));
  }
  addTrip(trip: Trip): Observable<Trip> { return this.http.post<Trip>(this.url, trip); }
  updateTrip(trip: Trip): Observable<Trip> {
    return this.http.put<Trip>(`${this.url}/${encodeURIComponent(trip.code)}`, trip);
  }
  deleteTrip(code: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${encodeURIComponent(code)}`);
  }
}

export function tripError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'The trip service is unavailable. Check the connection and try again.';
    return error.error?.message || 'The trip could not be saved. Please try again.';
  }
  return error instanceof Error ? error.message : 'Unable to load trips. Please try again.';
}
