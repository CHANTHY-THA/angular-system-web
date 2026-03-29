import { Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { UserPasswordComponent } from './change-password/change-password.component';

export const PagesRoutes: Routes = [
    {
        path: '',
        children: [
            {
                path: 'login',
                component: LoginComponent
            },
            {
                path: 'user-password',
                component: UserPasswordComponent
            }
        ]
    },
];
