import { Routes } from '@angular/router';
import { VoucherItemSummaryComponent } from './voucher-item/voucher-item-summary/voucher-item-summary.component';
import { VoucherItemFormComponent } from './voucher-item/voucher-item-form/voucher-item-form.component';
import { VoucherFormComponent } from './payment-voucher/voucher-form/voucher-form.component';
import { VoucherSummaryComponent } from './payment-voucher/voucher-summary/voucher-summary.component';


export const VoucherRoutes: Routes = [
    {
        path: '',
        children: [
            {
                path: 'voucher-summary',
                component: VoucherSummaryComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'voucher-form',
                component: VoucherFormComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'voucher-form/:id',
                component: VoucherFormComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'payment-voucher-item',
                component: VoucherItemSummaryComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'payment-voucher-item-form',
                component: VoucherItemFormComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'payment-voucher-item-form/:id',
                component: VoucherItemFormComponent
            }
        ]
    }
]