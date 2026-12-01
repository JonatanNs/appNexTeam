import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { HeaderConversation } from './header-conversation';

describe('HeaderConversation', () => {
  let component: HeaderConversation;
  let fixture: ComponentFixture<HeaderConversation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderConversation],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderConversation);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('conversation', null);
    fixture.componentRef.setInput('isGroup', false);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
