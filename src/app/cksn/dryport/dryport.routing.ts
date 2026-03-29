import { Routes } from '@angular/router';
import { DryPortComponent } from './dryport.component';
import { DryPortFormComponent } from './dryport-form/dryport-form.component';

export const DryPortRoutes: Routes = [
    {
        path: '',
        children: [
            {
                path: 'dryport-summary',
                component: DryPortComponent
            },
            {
                path: 'dryPort-form',
                component: DryPortFormComponent
            },
            {
                path: 'dryPort-form/:id',
                component: DryPortFormComponent
            }
        ]
    }
]