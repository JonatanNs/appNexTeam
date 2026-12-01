import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { UpdateConversation } from './update-conversation';

describe('UpdateConversation', () => {
  let component: UpdateConversation;
  let fixture: ComponentFixture<UpdateConversation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UpdateConversation],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(UpdateConversation);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('conversationId', 'conv-1');
    fixture.componentRef.setInput('conversation', null);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
