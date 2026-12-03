import { TestBed } from '@angular/core/testing';
import { MyEmail } from './my-email';

describe('MyEmail', () => {
  let service: MyEmail;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MyEmail);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
