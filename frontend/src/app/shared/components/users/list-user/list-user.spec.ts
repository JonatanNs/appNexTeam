import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ListUser } from './list-user';

describe('ListUser', () => {
  let component: ListUser;
  let fixture: ComponentFixture<ListUser>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListUser],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ListUser);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('users', {
      status: 200,
      code: 'OK',
      message: '',
      data: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 12, first: true, last: true, empty: true },
    });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
