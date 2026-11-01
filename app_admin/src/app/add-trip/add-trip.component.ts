import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { Trip } from '../models/trip';
import { TripFormComponent } from '../trip-form/trip-form.component';
import { TripDataService, tripError } from '../services/trip-data.service';
@Component({ selector: 'app-add-trip', standalone: true, imports: [TripFormComponent],
  templateUrl: './add-trip.component.html', styleUrl: './add-trip.component.css' })
export class AddTripComponent {
  busy = false; error = '';
  constructor(private service: TripDataService, private router: Router) {}
  saveTrip(trip: Trip): void {
    if (this.busy) return;
    this.busy = true; this.error = '';
    this.service.addTrip(trip).subscribe({
      next: saved => {
        this.service.notice = `${saved.name} was added successfully.`;
        this.service.highlightedCode = saved.code;
        this.router.navigate(['/']);
      },
      error: error => { this.error = tripError(error); this.busy = false; }
    });
  }
}
