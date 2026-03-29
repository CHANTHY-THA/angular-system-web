import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators, AbstractControl, ValidatorFn } from '@angular/forms';
import { Router } from '@angular/router';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { UserService } from 'src/app/services/user/user.service';
import { AlertService } from 'src/app/shared/alert/alert.service';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';

@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.scss']
})
export class UserPasswordComponent implements OnInit {
  session = new SessionManagement();
  permission: Permission;
  user: UserModel;
  loading = false;
  showPasswordRules = false;
  errorMessage = '';

  showOldPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;

  passwordForm = this.fb.group({
    oldPassword: ['', Validators.required],
    password: ['', [
      Validators.required,
      Validators.minLength(8),
      Validators.pattern(/[a-z]/),
      Validators.pattern(/[A-Z]/),
      Validators.pattern(/[0-9]/),
      Validators.pattern(/[\W_]/)
    ]],
    confirmPassword: ['', Validators.required]
  }, {
    validators: [this.passwordsMatchValidator, this.oldNewDifferentValidator()]
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly userService: UserService,
    private readonly alertService: AlertService,
    private readonly router: Router,
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(p => p.pageID === Criterial.dashboardID);
  }

  get f() { return this.passwordForm.controls; }
  get newPassword() { return this.passwordForm.get('password')?.value || ''; }

  get rules() {
    const p = this.newPassword;
    return {
      minLength: p.length >= 8,
      lowerCase: /[a-z]/.test(p),
      upperCase: /[A-Z]/.test(p),
      digit: /[0-9]/.test(p),
      specialChar: /[\W_]/.test(p),
      match: !!p && p === this.passwordForm.get('confirmPassword')?.value
    };
  }

  get strengthScore(): number {
    return Object.values(this.rules).filter(Boolean).length;
  }

  get strengthLabel(): { text: string; color: string } {
    const score = this.strengthScore;
    if (score <= 2) return { text: 'Weak', color: '#ef4444' };
    if (score <= 4) return { text: 'Fair', color: '#f59e0b' };
    if (score === 5) return { text: 'Good', color: '#3b82f6' };
    return { text: 'Strong', color: '#16a34a' };
  }

  private passwordsMatchValidator(form: AbstractControl) {
    const pwd = form.get('password')?.value;
    const confirm = form.get('confirmPassword')?.value;
    return pwd && confirm && pwd !== confirm ? { mismatch: true } : null;
  }

  private oldNewDifferentValidator(): ValidatorFn {
    return (form: AbstractControl) => {
      const oldPwd = form.get('oldPassword')?.value;
      const newPwd = form.get('password')?.value;
      return oldPwd && newPwd && oldPwd === newPwd ? { samePassword: true } : null;
    };
  }

  goToLogin(): void {
    this.router.navigate(['/pages/login']);
  }

  onSubmit(): void {
    if (this.passwordForm.invalid) return;

    this.loading = true;
    this.errorMessage = '';

    const { oldPassword, password } = this.passwordForm.value;
    const payload = {
      ID: Number.parseInt(this.session.getUID()),
      oldPassword,
      newPassword: password,
      expirationDate: new Date()
    };

    this.userService.changePassword(payload).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.status === StatusCode.success) {
          this.alertService.success('Password changed successfully!', { position: 'top-right' });
          this.router.navigate([this.permission?.isView ? '/dashboard' : '/']);
        } else {
          this.errorMessage = res.body?.[0]?.toString() ?? 'Failed to change password.';
        }
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'An error occurred. Please try again.';
      }
    });
  }
}
