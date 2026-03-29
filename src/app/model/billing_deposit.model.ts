import { BookingModel } from "./booking.model"
import { UserModel } from "./user.model"

export class BillingDepositModel {
    ID: number
    bookingID: number
    operationID: number
    CKSNFile: String
    refNo: String
    amount: number
    description: String
    bankCoa: String
    buyDutyTax: String
    isActive: number
    receiveDate: Date
    createdDate: Date
    modifyDate: Date
    lastmodifyBy: String
    editing: boolean = false
    operation?: UserModel
    booking?: BookingModel
}