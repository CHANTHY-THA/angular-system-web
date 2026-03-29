import { Routes } from '@angular/router';
import { CarrierFormComponent } from './carrier-form/carrier-form.component';
import { CarrierComponent } from './carrier-summary/carrier.component';

export const CarrierRoutes: Routes = [
    {
        path: '',
        children: [
            {
                path: 'carrier',
                component: CarrierComponent
            },

            {
                path: 'carrier-form',
                component: CarrierFormComponent
            },
            {
                path: 'carrier-form/:id',
                component: CarrierFormComponent
            }
        ]
    }
]