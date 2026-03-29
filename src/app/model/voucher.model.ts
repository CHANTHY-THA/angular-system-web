import { CarrierModel } from "./carrier.model";
import { PreData } from "./pre.data";
import { UserModel } from "./user.model";
import { VoucherServiceItemModel } from "./voucher_service_item.model";

export class VoucherModel {
    ID: number;
    voucherTypeID: number;
    userID: number;
    paymentToID: number;
    voucherStatusID: number;
    voucherStatus?: PreData;
    voucherNo: string;
    VoucherRef: string;
    amount_dr_total: number;
    amount_cr_total: number;
    remark: string;
    isActive: boolean;
    modified_by: string;
    modified_at: Date;
    voucher_date: Date;
    completed_at: Date;
    created_at: Date;
    isLogo: boolean = false;
    isDownload: boolean = false;
    voucherService?: VoucherServiceItemModel[] = [];
    voucherType?: PreData;
    user?: UserModel;
    paymentTo: CarrierModel;
    paymentToList?: { ID?: number; voucherID?: number; carrierID: number; carrier?: CarrierModel; sortOrder?: number }[];
}