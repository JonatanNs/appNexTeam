import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { FormAdduser } from './form-adduser';

describe('FormAdduser', () => {
  let component: FormAdduser;
  let fixture: ComponentFixture<FormAdduser>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormAdduser],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(FormAdduser);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
