import { Pre_expenseModel } from "./expenst_list.model"

export class ServiceOperationModel {
    ID: number
    CoaID: number
    sopID: number
    expenseopsID: number
    templateID: number
    serviceName: String
    quantity: any
    Cost = 0
    secondCost: number = 0
    expenseStatusID: number
    Description: String
    isActive: number
    createdDate: String
    editing:boolean = false
    Type: number
    serviceops?: Pre_expenseModel
    isFlexible: boolean = false
    isSecondCost: boolean = false
}