
import { CarrierModel } from "./carrier.model"
import { ThcPreDataDepositSizeModule } from "./thcdeposit_size.model"
import { ThcCarrConsigneeModel } from "./thcpredataconsignee.model"
import { UserModel } from "./user.model"

export class ThcPreDataModule{
    ID:number
    carrierID: number
    carrierName: String
    createdDate:Date
    operationID: number
    isActive:number = 1
    editing: boolean = false
    lastmodify_by: String
    modifyDate: Date
    isEdit: boolean = false
    carrier?: CarrierModel
    user?: UserModel
    thcPredataConsignee:ThcCarrConsigneeModel[] = []
    thcPredataDepositSize:ThcPreDataDepositSizeModule[] = []
}