import { VoucherModel } from "./voucher.model";
import { CoaModel } from "./coa.model";
import { BookingModel } from "./booking.model";

export class VoucherServiceItemModel {
    ID: number;
    voucherID: number;
    coaID: number;
    bookingID: number;
    amount_dr: number;
    amount_cr: number;
    description: string;
    isActive: boolean = true;
    created_at: Date;
    voucher?: VoucherModel;
    coa?: CoaModel;
    booking?: BookingModel;
    sortOrder: number = 0;
    editing: boolean = false;
}