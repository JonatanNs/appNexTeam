import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { TableListUser } from './table-list-user';

describe('TableListUser', () => {
  let component: TableListUser;
  let fixture: ComponentFixture<TableListUser>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TableListUser],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(TableListUser);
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
