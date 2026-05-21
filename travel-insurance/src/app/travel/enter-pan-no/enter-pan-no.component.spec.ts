import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EnterPanNoComponent } from './enter-pan-no.component';

describe('EnterPanNoComponent', () => {
  let component: EnterPanNoComponent;
  let fixture: ComponentFixture<EnterPanNoComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [EnterPanNoComponent]
    });
    fixture = TestBed.createComponent(EnterPanNoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
