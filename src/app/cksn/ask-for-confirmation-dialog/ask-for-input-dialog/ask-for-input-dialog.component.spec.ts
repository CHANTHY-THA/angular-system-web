import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AskForInputDialogComponent } from './ask-for-input-dialog.component';

describe('AskForInputDialogComponent', () => {
  let component: AskForInputDialogComponent;
  let fixture: ComponentFixture<AskForInputDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AskForInputDialogComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AskForInputDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
