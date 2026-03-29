import { Routes } from '@angular/router';
import { BookingsComponent } from './booking-home/booking-home.component';
import { BookingFormComponent } from './booking-form/booking-form.component';
import { ContainerComponent } from './containers/container.component';
import { HomeComponent } from './home/home.component';
import { BookingDetailComponent } from './booking-detail/booking-detail.component';
import { FleetFormComponent } from './containers/fleet-form/fleet-form.component';
import { FleetBizPartnerComponent } from './containers/fleet-biz-partner/fleet-biz-summary/fleet-biz-partner.component';
import { FleetBizFormComponent } from './containers/fleet-biz-partner/fleet-biz-form/fleet-biz-form.component';
import { CostServiceComponent } from './cost-service/cost-service.component';
import { CostServiceFormComponent } from './cost-service/cost-service-form/cost-service-form.component';
import { FleetCostSummaryComponent } from './containers/fleet-cost/fleet-cost-summary/fleet-cost-summary.component';
import { FleetCostFormComponent } from './containers/fleet-cost/fleet-cost-form/fleet-cost-form.component';

export const BookingRoutes: Routes = [

    {
        path: '',
        children: [
            {
                path: 'home',
                component: HomeComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'bookings',
                component: BookingsComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'booking-form',
                component: BookingFormComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'booking-form/:id',
                component: BookingFormComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'booking-form/:id/:index',
                component: BookingFormComponent
            }

        ]
    },
    {
        path: '',
        children: [
            {
                path: 'booking-detail/:statusID/:fromDate/:toDate/:isView',
                component: BookingDetailComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'containers',
                component: ContainerComponent
            },
            {
                path: 'fleet-form/:id',
                component: FleetFormComponent
            },
            {
                path: 'fleet-bizPartner',
                component: FleetBizPartnerComponent
            },
            {
                path: 'fleet-bizPartner/:id',
                component: FleetBizFormComponent
            },
            {
                path: 'fleet-cost',
                component: FleetCostSummaryComponent
            },
            {
                path: 'fleet-cost-form/:id',
                component: FleetCostFormComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'cost-service',
                component: CostServiceComponent
            },
            {
                path: 'cost-service-form',
                component: CostServiceFormComponent
            },
            {
                path: 'cost-service-form/edit/:ID',
                component: CostServiceFormComponent
            },
        ]
    },


]