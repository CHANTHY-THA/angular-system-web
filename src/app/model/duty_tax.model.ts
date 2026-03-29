import { BookingModel } from "./booking.model"
import { DutyTaxServiceItemModel } from "./duty_tax_service_item.model"
import { PortModel } from "./port.model"
import { PreData } from "./pre.data"
import { UserModel } from "./user.model"

export class DutyTaxModel {
    ID: number
    bookingID: number
    userID: number
    approveID: number
    user?: UserModel
    approveBy?: UserModel
    booking?: BookingModel
    dutyTaxStatusID: number
    dutyTaxStatus?: PreData
    clearancePortID: number
    clearancePort?: PortModel
    CKSNFile: string
    reimburseType: string
    bankType: string
    isActive: boolean
    created_date: Date
    modify_date: Date
    modify_by: string
    dutyTaxService?: DutyTaxServiceItemModel[] = [];
    remark: string
    title: string = "Duty&Tax Payment Request Form";
    request_date: Date
    KHRAmount: number = 0
    rateAmount: number = 0
    submit_date: Date
    approve_date: Date
    revision: number
    vatNo: string
}