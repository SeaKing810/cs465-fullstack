import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, Router, ActivatedRoute, convertToParamMap } from '@angular/router';
import { AuthenticationService } from './services/authentication.service';
import { TripDataService } from './services/trip-data.service';
import { BROWSER_STORAGE } from './storage';
import { jwtInterceptor } from './utils/jwt.interceptor';
import { authGuard } from './utils/auth.guard';
import { LoginComponent } from './login/login.component';
import { TripCardComponent } from './trip-card/trip-card.component';
import { TripListingComponent } from './trip-listing/trip-listing.component';
import { NavbarComponent } from './navbar/navbar.component';
import { trips } from './data/trips';
import { of } from 'rxjs';
const token = (exp = Date.now()/1000 + 3600) => 'eyJhbGciOiJIUzI1NiJ9.' + btoa(JSON.stringify({email:'admin@example.test',name:'Test Admin',exp})).replace(/=/g,'') + '.test';
function memoryStorage(): Storage {
  const values=new Map<string,string>();
  return {get length(){return values.size;},clear:()=>values.clear(),getItem:k=>values.get(k)??null,setItem:(k,v)=>{values.set(k,v);},removeItem:k=>{values.delete(k);},key:i=>[...values.keys()][i]??null};
}
describe('Module Seven authentication and protected interface',()=>{
  let auth:AuthenticationService, http:HttpTestingController, router:Router;
  beforeEach(()=>{
    TestBed.configureTestingModule({imports:[LoginComponent,TripCardComponent,TripListingComponent,NavbarComponent],providers:[
      provideRouter([]),provideHttpClient(withInterceptors([jwtInterceptor])),provideHttpClientTesting(),
      {provide:BROWSER_STORAGE,useFactory:memoryStorage},
      {provide:ActivatedRoute,useValue:{snapshot:{queryParamMap:convertToParamMap({})}}}
    ]});
    auth=TestBed.inject(AuthenticationService);http=TestBed.inject(HttpTestingController);router=TestBed.inject(Router);
  });
  afterEach(()=>http.verify());
  it('handles missing, malformed and expired tokens without crashing',()=>{
    for(const value of ['', 'bad', 'a.!!!.b', token(1)]){auth.saveToken(value);expect(auth.isLoggedIn()).toBeFalse();expect(auth.getCurrentUser()).toBeNull();}
  });
  it('retrieves the current user and removes the token on logout',()=>{
    auth.saveToken(token());expect(auth.getCurrentUser()?.name).toBe('Test Admin');auth.logout();expect(auth.getToken()).toBe('');expect(auth.isLoggedIn()).toBeFalse();
  });
  it('waits for a successful login before saving the token',()=>{
    auth.login({email:'admin@example.test',name:''},'CourseTest123!').subscribe();expect(auth.isLoggedIn()).toBeFalse();
    const req=http.expectOne('http://localhost:3000/api/login');expect(req.request.headers.has('Authorization')).toBeFalse();req.flush({token:token()});expect(auth.isLoggedIn()).toBeTrue();
  });
  it('sends tokens only to the intended API and omits authentication endpoints',()=>{
    auth.saveToken(token());const client=TestBed.inject(HttpClient);
    for(const url of ['http://localhost:3000/api/trips','https://example.test/api/trips','http://localhost:3000/api/login','http://localhost.evil.test:3000/api/trips']){
      client.get(url).subscribe();const req=http.expectOne(url);expect(req.request.headers.has('Authorization')).toBe(url==='http://localhost:3000/api/trips');req.flush([]);
    }
  });
  it('clears a rejected session and routes to login on a protected 401',()=>{
    auth.saveToken(token());const navigate=spyOn(router,'navigate').and.resolveTo(true);
    TestBed.inject(TripDataService).deleteTrip('MOCK').subscribe({error:()=>{}});
    http.expectOne('http://localhost:3000/api/trips/MOCK').flush({message:'Expired'},{status:401,statusText:'Unauthorized'});
    expect(auth.isLoggedIn()).toBeFalse();expect(navigate).toHaveBeenCalled();
  });
  it('guards direct add/edit URLs and allows signed-in access',()=>{
    const call=()=>TestBed.runInInjectionContext(()=>authGuard({} as any,{url:'/add-trip'} as any));
    expect(router.serializeUrl(call() as any)).toContain('/login?returnUrl=%2Fadd-trip');auth.saveToken(token());expect(call()).toBeTrue();
  });
  it('hides trip edit/delete controls until login',()=>{
    const f=TestBed.createComponent(TripCardComponent);f.componentRef.setInput('trip',trips[0]);f.detectChanges();
    expect(f.nativeElement.querySelector('button')).toBeNull();expect(f.nativeElement.querySelector('a')).toBeNull();
    auth.saveToken(token());f.detectChanges();expect(f.nativeElement.textContent).toContain('Edit Trip');expect(f.nativeElement.textContent).toContain('Delete Trip');
    auth.logout();f.detectChanges();expect(f.nativeElement.querySelector('button')).toBeNull();
  });
  it('hides Add Trip and blocks deletion while logged out',()=>{
    const service=TestBed.inject(TripDataService);spyOn(service,'getTrips').and.returnValue(of(trips));const del=spyOn(service,'deleteTrip');
    const f=TestBed.createComponent(TripListingComponent);f.detectChanges();expect(f.nativeElement.querySelector('a')).toBeNull();
    f.componentInstance.pendingDelete=trips[0];f.componentInstance.confirmDelete();expect(del).not.toHaveBeenCalled();
    auth.saveToken(token());f.detectChanges();expect(f.nativeElement.textContent).toContain('Add Trip');
  });
  it('validates login fields without issuing a request',()=>{
    const f=TestBed.createComponent(LoginComponent);f.detectChanges();f.componentInstance.submit();f.detectChanges();expect(f.nativeElement.textContent).toContain('Enter a valid email and password');http.expectNone('http://localhost:3000/api/login');
  });
  it('shows login failures without navigating or enabling controls',()=>{
    const f=TestBed.createComponent(LoginComponent);const navigate=spyOn(router,'navigateByUrl').and.resolveTo(true);
    f.componentInstance.form.setValue({email:'admin@example.test',password:'WrongPassword!'});f.componentInstance.submit();
    http.expectOne('http://localhost:3000/api/login').flush({message:'Email or password is incorrect.'},{status:401,statusText:'Unauthorized'});
    f.detectChanges();expect(f.nativeElement.textContent).toContain('Email or password is incorrect');expect(navigate).not.toHaveBeenCalled();expect(auth.isLoggedIn()).toBeFalse();
  });
  it('redirects after login success and clears the password field',()=>{
    const f=TestBed.createComponent(LoginComponent);const navigate=spyOn(router,'navigateByUrl').and.resolveTo(true);
    f.componentInstance.form.setValue({email:'admin@example.test',password:'CourseTest123!'});f.componentInstance.submit();expect(navigate).not.toHaveBeenCalled();
    http.expectOne('http://localhost:3000/api/login').flush({token:token()});expect(navigate).toHaveBeenCalledWith('/');expect(f.componentInstance.form.controls.password.value).toBe('');
  });
  it('toggles navigation and logs out from the actual button',()=>{
    const f=TestBed.createComponent(NavbarComponent);spyOn(router,'navigate').and.resolveTo(true);f.detectChanges();expect(f.nativeElement.textContent).toContain('Log In');
    auth.saveToken(token());f.detectChanges();expect(f.nativeElement.textContent).toContain('Signed in as Test Admin');f.nativeElement.querySelector('button').click();f.detectChanges();expect(auth.isLoggedIn()).toBeFalse();expect(f.nativeElement.textContent).toContain('Log In');
  });
});
