import { AuthenticationService } from './services/authentication.service';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, HttpErrorResponse } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, Router, ActivatedRoute, convertToParamMap } from '@angular/router';
import { By } from '@angular/platform-browser';
import { of, throwError, Subject } from 'rxjs';
import { Trip } from './models/trip';
import { trips } from './data/trips';
import { TripDataService } from './services/trip-data.service';
import { TripCardComponent } from './trip-card/trip-card.component';
import { TripListingComponent } from './trip-listing/trip-listing.component';
import { TripFormComponent } from './trip-form/trip-form.component';
import { AddTripComponent } from './add-trip/add-trip.component';
import { EditTripComponent } from './edit-trip/edit-trip.component';

const fixture = () => new Trip({ ...trips[0], code: 'MOCK6', start: '2027-03-14T00:00:00.000Z' });
const failure = () => throwError(() => new HttpErrorResponse({status: 409, error: {message: 'That trip code already exists.'}}));
function mockService() {
  const service = jasmine.createSpyObj<TripDataService>('TripDataService', ['getTrips','getTrip','addTrip','updateTrip','deleteTrip']);
  service.getTrips.and.returnValue(of(trips)); service.getTrip.and.returnValue(of(fixture()));
  service.addTrip.and.callFake(t => of(t)); service.updateTrip.and.callFake(t => of(t)); service.deleteTrip.and.returnValue(of(undefined));
  service.notice = ''; service.highlightedCode = ''; return service;
}

describe('TripDataService HTTP contracts', () => {
  let service: TripDataService; let http: HttpTestingController;
  beforeEach(() => { TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]}); service=TestBed.inject(TripDataService); http=TestBed.inject(HttpTestingController); });
  afterEach(() => http.verify());
  it('GETs the list and converts JSON records to Trip instances', () => {
    service.getTrips().subscribe(result => { expect(result.length).toBe(3); expect(result[0] instanceof Trip).toBeTrue(); });
    const req=http.expectOne(service.url); expect(req.request.method).toBe('GET'); req.flush(trips);
  });
  it('GETs a single trip using the one-item-array API contract', () => {
    service.getTrip('MOCK6').subscribe(result => expect(result.code).toBe('MOCK6'));
    const req=http.expectOne(service.url+'/MOCK6'); expect(req.request.method).toBe('GET'); req.flush([fixture()]);
  });
  it('reports an empty single-trip result', () => {
    service.getTrip('missing').subscribe({error:e => expect(e.message).toBe('Trip not found.')}); http.expectOne(service.url+'/missing').flush([]);
  });
  it('POSTs every field of a new trip', () => {
    const trip=fixture(); service.addTrip(trip).subscribe(t => expect(t.code).toBe(trip.code));
    const req=http.expectOne(service.url); expect(req.request.method).toBe('POST'); expect(req.request.body).toEqual(trip); req.flush(trip,{status:201,statusText:'Created'});
  });
  it('PUTs changed fields to the code-specific endpoint', () => {
    const trip=new Trip({...fixture(),perPerson:'1499.00'}); service.updateTrip(trip).subscribe(t => expect(t.perPerson).toBe('1499.00'));
    const req=http.expectOne(service.url+'/MOCK6'); expect(req.request.method).toBe('PUT'); expect(req.request.body).toEqual(trip); req.flush(trip);
  });
  it('DELETEs the selected trip', () => {
    service.deleteTrip('MOCK6').subscribe(); const req=http.expectOne(service.url+'/MOCK6'); expect(req.request.method).toBe('DELETE'); req.flush(null,{status:204,statusText:'No Content'});
  });
  it('propagates backend validation errors to callers', () => {
    service.addTrip(fixture()).subscribe({error:e=>expect(e.status).toBe(409)}); http.expectOne(service.url).flush({message:'Duplicate'},{status:409,statusText:'Conflict'});
  });
});

describe('Reusable trip card with mock data', () => {
  beforeEach(() => TestBed.configureTestingModule({imports:[TripCardComponent],providers:[provideRouter([]),{provide:AuthenticationService,useValue:{isLoggedIn:()=>true}}]}));
  it('renders data, currency, UTC date, image and the trip-specific edit link', () => {
    const f=TestBed.createComponent(TripCardComponent); f.componentRef.setInput('trip',fixture()); f.detectChanges();
    const el:HTMLElement=f.nativeElement; expect(el.textContent).toContain(fixture().name); expect(el.textContent).toContain('Mar 14, 2027');
    expect(el.querySelector('img')?.getAttribute('src')).toBe('assets/images/'+fixture().image);
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/edit-trip/MOCK6'); expect(el.textContent).toContain('$');
  });
  it('emits the selected trip when Delete Trip is clicked', () => {
    const f=TestBed.createComponent(TripCardComponent); f.componentRef.setInput('trip',fixture()); f.detectChanges(); const emit=spyOn(f.componentInstance.deleteRequested,'emit');
    f.nativeElement.querySelector('button').click(); expect(emit).toHaveBeenCalledWith(fixture());
  });
});

describe('Trip listing with a mocked data service', () => {
  let service:ReturnType<typeof mockService>;
  beforeEach(() => { service=mockService(); TestBed.configureTestingModule({imports:[TripListingComponent],providers:[provideRouter([]),{provide:AuthenticationService,useValue:{isLoggedIn:()=>true}},{provide:TripDataService,useValue:service}]}); });
  it('creates one reusable card per returned trip', () => { const f=TestBed.createComponent(TripListingComponent); f.detectChanges(); expect(f.debugElement.queryAll(By.directive(TripCardComponent)).length).toBe(3); });
  it('displays an empty state', () => { service.getTrips.and.returnValue(of([])); const f=TestBed.createComponent(TripListingComponent); f.detectChanges(); expect(f.nativeElement.textContent).toContain('No trips are currently available'); });
  it('displays a connection error and retries', () => {
    service.getTrips.and.returnValue(throwError(()=>new HttpErrorResponse({status:0}))); const f=TestBed.createComponent(TripListingComponent); f.detectChanges(); expect(f.nativeElement.textContent).toContain('service is unavailable');
    service.getTrips.and.returnValue(of(trips)); f.nativeElement.querySelector('button').click(); f.detectChanges(); expect(f.debugElement.queryAll(By.directive(TripCardComponent)).length).toBe(3);
  });
  it('requires confirmation before deletion and reloads after success', () => {
    const f=TestBed.createComponent(TripListingComponent); f.detectChanges(); f.debugElement.query(By.directive(TripCardComponent)).componentInstance.deleteRequested.emit(trips[0]); f.detectChanges();
    expect(service.deleteTrip).not.toHaveBeenCalled(); const buttons:Array<HTMLButtonElement>=Array.from(f.nativeElement.querySelectorAll('button')); buttons.find(b=>b.textContent?.includes('Confirm Delete'))!.click();
    f.detectChanges(); expect(service.deleteTrip).toHaveBeenCalledWith(trips[0].code); expect(service.getTrips).toHaveBeenCalledTimes(2); expect(f.componentInstance.pendingDelete).toBeNull();
  });
  it('shows a deletion error without claiming success', () => {
    service.deleteTrip.and.returnValue(failure()); const f=TestBed.createComponent(TripListingComponent); f.detectChanges(); f.componentInstance.pendingDelete=fixture(); f.componentInstance.confirmDelete(); f.detectChanges();
    expect(f.componentInstance.pendingDelete).not.toBeNull(); expect(f.nativeElement.textContent).toContain('already exists'); expect(f.componentInstance.notice).toBe('');
  });
});

describe('Shared add/edit reactive form', () => {
  beforeEach(() => TestBed.configureTestingModule({imports:[TripFormComponent],providers:[provideRouter([]),{provide:AuthenticationService,useValue:{isLoggedIn:()=>true}}]}));
  it('blocks empty forms and displays validation feedback', () => {
    const f=TestBed.createComponent(TripFormComponent); f.detectChanges(); const emit=spyOn(f.componentInstance.save,'emit'); f.nativeElement.querySelector('form').dispatchEvent(new Event('submit')); f.detectChanges();
    expect(emit).not.toHaveBeenCalled(); expect(f.nativeElement.textContent).toContain('Please correct'); expect(f.nativeElement.querySelectorAll('[aria-invalid="true"]').length).toBe(8);
  });
  it('converts an ISO timestamp to a date input and locks the code while editing', () => {
    const f=TestBed.createComponent(TripFormComponent); f.componentRef.setInput('trip',fixture()); f.componentRef.setInput('editing',true); f.detectChanges();
    expect(f.nativeElement.querySelector('#start').value).toBe('2027-03-14'); expect(f.nativeElement.querySelector('#code').readOnly).toBeTrue();
  });
  it('rejects whitespace, negative price and path traversal', () => {
    const f=TestBed.createComponent(TripFormComponent); f.componentRef.setInput('trip',fixture()); f.detectChanges();
    for(const change of [{name:'  '},{perPerson:'-1'},{image:'../secret.png'}]) { f.componentInstance.form.patchValue({...fixture(),start:'2027-03-14',...change}); expect(f.componentInstance.form.invalid).toBeTrue(); }
  });
  it('emits a valid Trip and preserves an unchanged ISO timestamp', () => {
    const f=TestBed.createComponent(TripFormComponent); f.componentRef.setInput('trip',fixture()); f.detectChanges(); const emit=spyOn(f.componentInstance.save,'emit'); f.componentInstance.form.patchValue({name:'Edited Reef'}); f.componentInstance.onSubmit();
    expect(emit).toHaveBeenCalledWith(new Trip({...fixture(),name:'Edited Reef'}));
  });
  it('retains user edits when a server error or busy state changes', () => {
    const f=TestBed.createComponent(TripFormComponent); f.componentRef.setInput('trip',fixture()); f.detectChanges(); f.componentInstance.form.patchValue({name:'Unsaved edit'});
    f.componentRef.setInput('busy',true); f.detectChanges(); f.componentRef.setInput('busy',false); f.componentRef.setInput('error','Try again'); f.detectChanges();
    expect(f.nativeElement.querySelector('#name').value).toBe('Unsaved edit'); expect(f.nativeElement.textContent).toContain('Try again');
  });
});

describe('Add and edit request flows', () => {
  let service:ReturnType<typeof mockService>; let navigate:jasmine.Spy;
  beforeEach(() => {
    service=mockService(); TestBed.configureTestingModule({imports:[AddTripComponent,EditTripComponent],providers:[provideRouter([]),{provide:AuthenticationService,useValue:{isLoggedIn:()=>true}},{provide:TripDataService,useValue:service},{provide:ActivatedRoute,useValue:{paramMap:of(convertToParamMap({tripCode:'MOCK6'}))}}]});
    navigate=spyOn(TestBed.inject(Router),'navigate').and.resolveTo(true);
  });
  it('adds a trip and navigates only after POST succeeds', () => {
    const pending=new Subject<Trip>(); service.addTrip.and.returnValue(pending); const f=TestBed.createComponent(AddTripComponent); f.componentInstance.saveTrip(fixture()); expect(navigate).not.toHaveBeenCalled();
    pending.next(fixture()); expect(navigate).toHaveBeenCalledWith(['/']); expect(service.notice).toContain('added successfully');
  });
  it('keeps the add form open after a failed POST', () => { service.addTrip.and.returnValue(failure()); const f=TestBed.createComponent(AddTripComponent); f.componentInstance.saveTrip(fixture()); f.detectChanges(); expect(navigate).not.toHaveBeenCalled(); expect(f.nativeElement.textContent).toContain('already exists'); expect(f.componentInstance.busy).toBeFalse(); });
  it('loads the route-selected trip and saves changes using PUT', () => {
    const f=TestBed.createComponent(EditTripComponent); f.detectChanges(); expect(service.getTrip).toHaveBeenCalledWith('MOCK6'); expect(f.nativeElement.querySelector('#name').value).toBe(fixture().name);
    const changed=new Trip({...fixture(),perPerson:'1499.00'}); f.componentInstance.saveTrip(changed); expect(service.updateTrip).toHaveBeenCalledWith(changed); expect(navigate).toHaveBeenCalledWith(['/']); expect(service.notice).toContain('updated successfully');
  });
  it('shows a missing-trip error instead of an editable blank form', () => { service.getTrip.and.returnValue(throwError(()=>new HttpErrorResponse({status:404,error:{message:'Trip not found.'}}))); const f=TestBed.createComponent(EditTripComponent); f.detectChanges(); expect(f.nativeElement.textContent).toContain('Trip not found.'); expect(f.nativeElement.querySelector('form')).toBeNull(); });
  it('keeps the edit screen open after a failed PUT', () => { service.updateTrip.and.returnValue(failure()); const f=TestBed.createComponent(EditTripComponent); f.detectChanges(); f.componentInstance.saveTrip(fixture()); f.detectChanges(); expect(navigate).not.toHaveBeenCalled(); expect(f.nativeElement.textContent).toContain('already exists'); });
});
