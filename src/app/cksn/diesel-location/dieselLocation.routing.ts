import { Routes } from '@angular/router';
import { DieselLocationFormComponent } from './diesel-location-form/diesel-location-form.component';
import { DieselLocationComponent } from './diesel-location-summary/diesel-location.component';
export const DieselLocationRoutes: Routes = [
    {
        path: '',
        children: [
            {
                path: 'diesel-location',
                component: DieselLocationComponent
            },
            {
                path: 'diesel-location-form',
                component: DieselLocationFormComponent
            },
            {
                path: 'diesel-location-form/:id',
                component: DieselLocationFormComponent
            }
        ]
    }
]