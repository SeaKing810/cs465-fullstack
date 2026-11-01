process.env.JWT_SECRET = require('node:crypto').randomBytes(48).toString('hex');
const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');
const dbName = `travlr_m7_auth_test_${process.pid}_${Date.now()}`;
process.env.MONGODB_URI = `mongodb://127.0.0.1:27017/${dbName}`;
const app = require('../app');
const db = require('../app_api/models/db');
const User = require('../app_api/models/user');
const Trip = require('../app_api/models/travlr');
const security = require('../app_api/config/security');
const person = { name:'Mock Administrator', email:'mock@example.test', password:'CourseTest123!' };
let server, base, token, id;
const send = (path, body, headers={}) => fetch(base + path, {method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
before(async()=>{
  await db.ready; await Promise.all([User.init(),Trip.init()]);
  await Trip.insertMany(require('../data/trips.json'));
  server=app.listen(0,'127.0.0.1');await once(server,'listening');base=`http://127.0.0.1:${server.address().port}`;
});
after(async()=>{
  if(server) await new Promise(r=>server.close(r));
  if(db.connection.name===dbName) await db.connection.dropDatabase();await db.disconnect();
});
test('registration stores salt and hash, returns a one-hour signed JWT and never stores plaintext',async()=>{
  const res=await send('/api/register',person);assert.equal(res.status,201);
  assert.equal(res.headers.get('cache-control'),'no-store');
  const body=await res.json();assert.deepEqual(Object.keys(body),['token']);token=body.token;
  const payload=jwt.verify(token,security.secret,{algorithms:['HS256'],issuer:security.issuer,audience:security.audience});id=payload._id;
  assert.equal(payload.name,person.name);assert.equal(payload.email,person.email);assert.equal(payload.exp-payload.iat,3600);
  const raw=await User.collection.findOne({email:person.email});assert.ok(raw.hash);assert.ok(raw.salt);assert.equal(raw.password,undefined);assert.notEqual(raw.hash,person.password);
  const publicUser=await User.findOne({email:person.email}).lean();assert.equal(publicUser.hash,undefined);assert.equal(publicUser.salt,undefined);
});
test('duplicate normalized email is rejected without creating another user',async()=>{
  assert.equal((await send('/api/register',{...person,email:'MOCK@example.test'})).status,409);
  assert.equal(await User.countDocuments({}),1);
});
test('registration rejects missing, oversized, malformed and object-valued input',async()=>{
  for(const body of [{},{...person,password:'short'},{...person,email:'bad'},{...person,email:{$ne:null}},{...person,name:' '},{...person,password:'x'.repeat(129)}]) {
    assert.equal((await send('/api/register',body)).status,400);
  }
});
test('login succeeds with normalized email and form-encoded data',async()=>{
  const res=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({email:'MOCK@example.test',password:person.password})});
  assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');
  assert.equal(jwt.verify((await res.json()).token,security.secret)._id,id);
});
test('wrong password and unknown account receive the same 401; malformed credentials receive 400',async()=>{
  const wrong=await send('/api/login',{...person,password:'incorrect'});const unknown=await send('/api/login',{...person,email:'unknown@example.test'});
  assert.equal(wrong.status,401);assert.equal(unknown.status,401);assert.deepEqual(await wrong.json(),await unknown.json());
  for(const body of [{},{...person,password:{$ne:null}},{...person,email:['mock@example.test']}]) assert.equal((await send('/api/login',body)).status,400);
});
test('POST PUT and DELETE reject missing, malformed, tampered, expired, wrong-audience and unsigned tokens without mutations',async()=>{
  const payload={_id:id,email:person.email,name:person.name};
  const sign=(options={},secret=security.secret)=>jwt.sign(payload,secret,{algorithm:'HS256',expiresIn:'1h',issuer:security.issuer,audience:security.audience,...options});
  const invalid=['', 'Basic '+token, 'Bearer', 'Bearer bad', 'Bearer '+token+'x', 'Bearer '+sign({expiresIn:-1}),
    'Bearer '+sign({audience:'other-app'}),'Bearer '+sign({issuer:'other-issuer'}),'Bearer '+sign({},'another-secret'),
    'Bearer '+jwt.sign({...payload,exp:Math.floor(Date.now()/1000)+60},null,{algorithm:'none'})];
  const before=JSON.stringify(await Trip.find({}).lean());
  for(const value of invalid) for(const method of ['POST','PUT','DELETE']) {
    const path=method==='POST'?'/api/trips':'/api/trips/GALR210214';
    const res=await fetch(base+path,{method,headers:{Authorization:value,'Content-Type':'application/json'},body:JSON.stringify({...require('../data/trips.json')[0],name:'Unauthorized change'})});
    assert.equal(res.status,401,method+' '+value.slice(0,15));assert.ok((await res.json()).message);
  }
  assert.equal(JSON.stringify(await Trip.find({}).lean()),before);
});
test('public reads remain available while authenticated writes persist',async()=>{
  assert.equal((await fetch(base+'/api/trips')).status,200);
  const trip={...require('../data/trips.json')[0],code:'M7AUTH',name:'Authenticated trip'};
  assert.equal((await send('/api/trips',trip,{Authorization:'Bearer '+token})).status,201);
  assert.equal((await Trip.findOne({code:'M7AUTH'})).name,trip.name);
});
test('removing a user invalidates their otherwise-valid token',async()=>{
  await User.deleteOne({_id:id});
  assert.equal((await fetch(base+'/api/trips/M7AUTH',{method:'DELETE',headers:{Authorization:'Bearer '+token}})).status,401);
  assert.equal(await Trip.countDocuments({code:'M7AUTH'}),1);
});
test('independent random salts produce different hashes for the same password',async()=>{
  const a=new User(person),b=new User(person);await a.setPassword(person.password);await b.setPassword(person.password);
  assert.notEqual(a.salt,b.salt);assert.notEqual(a.hash,b.hash);assert.ok(await a.validPassword(person.password));assert.equal(await a.validPassword('incorrect'),false);
});
