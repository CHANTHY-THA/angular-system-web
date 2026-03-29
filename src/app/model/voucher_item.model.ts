import { CoaModel } from "./coa.model";
import { VoucherServiceItemModel } from "./voucher_service_item.model";

export class VoucherItemModel {
    ID: number;
    coaID: number;
    name: string;
    amount: number;
    description: string;
    isActive: boolean;
    date: Date;
    // One to many relation ship
    voucherServiceItemList?: VoucherServiceItemModel[] = [];
    // Many to one
    coa?: CoaModel;
}
