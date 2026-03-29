import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProfileDilogComponent } from './profile-dilog.component';

describe('ProfileDilogComponent', () => {
  let component: ProfileDilogComponent;
  let fixture: ComponentFixture<ProfileDilogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ProfileDilogComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ProfileDilogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
