import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ThcPredataFormComponent } from './thc-predata-form.component';

describe('ThcPredataFormComponent', () => {
  let component: ThcPredataFormComponent;
  let fixture: ComponentFixture<ThcPredataFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ThcPredataFormComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ThcPredataFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
