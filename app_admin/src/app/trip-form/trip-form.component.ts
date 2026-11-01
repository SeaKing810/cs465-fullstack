import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Trip } from '../models/trip';
@Component({ selector: 'app-trip-form', standalone: true, imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './trip-form.component.html', styleUrl: './trip-form.component.css' })
export class TripFormComponent implements OnChanges {
  @Input() trip?: Trip;
  @Input() editing = false;
  @Input() busy = false;
  @Input() error = '';
  @Output() save = new EventEmitter<Trip>();
  submitted = false;
  readonly form;
  constructor(builder: FormBuilder) {
    this.form = builder.nonNullable.group({
      code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]{1,40}$/)]],
      name: ['', [Validators.required, Validators.pattern(/\S/)]],
      length: ['', [Validators.required, Validators.pattern(/\S/)]],
      start: ['', Validators.required],
      resort: ['', [Validators.required, Validators.pattern(/\S/)]],
      perPerson: ['', [Validators.required, Validators.pattern(/^\d+(?:\.\d{2})?$/)]],
      image: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i)]],
      description: ['', [Validators.required, Validators.pattern(/\S/)]]
    });
  }
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['trip'] && this.trip) this.form.patchValue({ ...this.trip, start: this.trip.start.slice(0, 10) });
  }
  invalid(field: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.submitted);
  }
  onSubmit(): void {
    this.submitted = true;
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy) return;
    const values = this.form.getRawValue();
    // Preserve the existing timestamp when only other trip fields are edited.
    const start = this.trip && values.start === this.trip.start.slice(0, 10)
      ? this.trip.start : values.start;
    this.save.emit(new Trip({ ...values, start }));
  }
}
