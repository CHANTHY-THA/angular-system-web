import { CoaModel } from "./coa.model"

export class DutyTaxItemModel {
    ID: number
    coaID: number
    En_name: string
    type: string
    description: string
    modify_by: string
    cost: number
    isActive: boolean
    created_date: Date
    modify_date: Date
    coa?: CoaModel
    editing: boolean = false
}