import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PolicyDownloadComponent } from './policy-download.component';

describe('PolicyDownloadComponent', () => {
  let component: PolicyDownloadComponent;
  let fixture: ComponentFixture<PolicyDownloadComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [PolicyDownloadComponent]
    });
    fixture = TestBed.createComponent(PolicyDownloadComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
