import { ServiceOperationModel } from "./service_operation.model"
import { UserModel } from "./user.model"

export class ExpenseTemplateModel {
    ID: number
    operationID: number
    title: string
    isActive: number
    createdDate: string
    servicetemplate?: ServiceOperationModel[] = []
    modify_date: Date
    lastmodify_by: string
    operation?:UserModel
    isCustomer: boolean = false
    isShipper: boolean = false
    isClearance: boolean = false
    isCommodity: boolean = false
    isSpecialtemp: boolean = false
    isSaveZeronum: boolean = false
}