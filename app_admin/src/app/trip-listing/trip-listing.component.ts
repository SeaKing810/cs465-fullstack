import { AuthenticationService } from '../services/authentication.service';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Trip } from '../models/trip';
import { TripDataService, tripError } from '../services/trip-data.service';
import { TripCardComponent } from '../trip-card/trip-card.component';
@Component({ selector: 'app-trip-listing', standalone: true, imports: [CommonModule, RouterLink, TripCardComponent],
  templateUrl: './trip-listing.component.html', styleUrl: './trip-listing.component.css' })
export class TripListingComponent implements OnInit {
  trips: Trip[] = [];
  loading = true;
  error = '';
  notice = '';
  highlightedCode = '';
  pendingDelete: Trip | null = null;
  deleting = false;
  constructor(private service: TripDataService, public auth: AuthenticationService) {}
  ngOnInit(): void {
    this.notice = this.service.notice;
    this.highlightedCode = this.service.highlightedCode;
    this.service.notice = '';
    this.service.highlightedCode = '';
    this.loadTrips();
  }
  loadTrips(): void {
    this.loading = true; this.error = '';
    this.service.getTrips().subscribe({
      next: trips => { this.trips = trips; this.loading = false; },
      error: error => { this.error = tripError(error); this.loading = false; }
    });
  }
  confirmDelete(): void {
    if (!this.auth.isLoggedIn() || !this.pendingDelete || this.deleting) return;
    const trip = this.pendingDelete;
    this.deleting = true; this.error = '';
    this.service.deleteTrip(trip.code).subscribe({
      next: () => {
        this.pendingDelete = null; this.deleting = false;
        this.notice = `${trip.name} was deleted.`;
        this.loadTrips();
      },
      error: error => { this.error = tripError(error); this.deleting = false; }
    });
  }
}
