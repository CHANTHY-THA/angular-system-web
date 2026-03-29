import { CoaModel } from "./coa.model"

export class ThcSaleServiceModel {
    ID: number
    coaID: number
    serviceName: string
    cost: number
    description: string
    isActive: boolean = true
    coa?: CoaModel
    createdDate: string
    editing: boolean = false
    modify_date: Date
    modify_by: string
}