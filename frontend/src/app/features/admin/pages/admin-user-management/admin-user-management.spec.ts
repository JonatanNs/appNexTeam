import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AdminUserManagement } from './admin-user-management';

describe('AdminUserManagement', () => {
  let component: AdminUserManagement;
  let fixture: ComponentFixture<AdminUserManagement>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminUserManagement],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminUserManagement);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
