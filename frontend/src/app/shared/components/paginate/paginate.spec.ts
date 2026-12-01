import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Paginate } from './paginate';

describe('Paginate', () => {
  let component: Paginate;
  let fixture: ComponentFixture<Paginate>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Paginate],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Paginate);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('totalPages', 1);
    fixture.componentRef.setInput('number', 0);
    fixture.componentRef.setInput('first', true);
    fixture.componentRef.setInput('last', true);
    fixture.componentRef.setInput('pageSize', 12);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
