export class Trip {
  _id?: string;
  code = '';
  name = '';
  length = '';
  start = '';
  resort = '';
  perPerson = '';
  image = '';
  description = '';
  constructor(values: Partial<Trip> = {}) { Object.assign(this, values); }
}
