import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CarrierThcPredataComponent } from './carrier-thc-predata.component';

describe('CarrierThcPredataComponent', () => {
  let component: CarrierThcPredataComponent;
  let fixture: ComponentFixture<CarrierThcPredataComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CarrierThcPredataComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CarrierThcPredataComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
