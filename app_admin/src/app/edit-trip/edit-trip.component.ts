import { Component, OnInit, DestroyRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Trip } from '../models/trip';
import { TripFormComponent } from '../trip-form/trip-form.component';
import { TripDataService, tripError } from '../services/trip-data.service';
@Component({ selector: 'app-edit-trip', standalone: true, imports: [CommonModule, RouterLink, TripFormComponent],
  templateUrl: './edit-trip.component.html', styleUrl: './edit-trip.component.css' })
export class EditTripComponent implements OnInit {
  trip?: Trip;
  loading = true; busy = false; error = '';
  private destroyRef = inject(DestroyRef);
  constructor(private service: TripDataService, private route: ActivatedRoute, private router: Router) {}
  ngOnInit(): void {
    this.route.paramMap.pipe(switchMap(params => {
      this.loading = true;
      return this.service.getTrip(params.get('tripCode') || '');
    }), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: trip => { this.trip = trip; this.loading = false; },
      error: error => { this.error = tripError(error); this.loading = false; }
    });
  }
  saveTrip(trip: Trip): void {
    if (this.busy) return;
    this.busy = true; this.error = '';
    this.service.updateTrip(trip).subscribe({
      next: saved => {
        this.service.notice = `${saved.name} was updated successfully.`;
        this.service.highlightedCode = saved.code;
        this.router.navigate(['/']);
      },
      error: error => { this.error = tripError(error); this.busy = false; }
    });
  }
}
