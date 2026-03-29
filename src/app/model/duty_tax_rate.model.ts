import { PreData } from "./pre.data"

export class DutyTaxRateModel {
    ID: number
    amount: number
    typeID: number
    description: string
    isActive: boolean = true
    createdDate: Date
    editing: boolean = false
    modify_by: string
    modify_date: Date
    rateType?: PreData
}