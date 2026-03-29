import { Routes } from '@angular/router';
import { UserComponent } from './user.component';
import { ChangePasswordComponent } from './change-password/change-password.component';
import { WizardComponent } from './edit-profile/wizard.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { UserSettingComponent } from './user-setting/user-setting.component';

export const UserRoutes: Routes = [
  {
    path: '',
    children: [{
      path: 'pages/user',
      component: UserComponent
    }]
  },

  {
    path: '',
    children: [
      {
        path: 'profile',
        component: UserComponent
      }
    ]
  },

  {
    path: '',
    children: [
      {
        path: 'editprofile',
        component: WizardComponent
      }
    ]
  },

  {
    path: '',
    children: [
      {
        path: 'change_password',
        component: ChangePasswordComponent
      }
    ]
  },

  {
    path: '',
    children: [
      {
        path: 'reset_password',
        component: ResetPasswordComponent
      }
    ]
  },
  {
    path: 'settings',
    component: UserSettingComponent
  }

];
