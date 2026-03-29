import { CustomerModel } from "./customer.model"

export class ThcCarrConsigneeModel{
    ID:number
    consigneeID:number
    carrDepoID:number
    createDate:Date
    isActive:number = 1
    editing: boolean = false
    consignee?: CustomerModel
}