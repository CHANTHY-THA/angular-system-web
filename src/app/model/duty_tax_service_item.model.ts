import { DutyTaxItemModel } from "./duty_tax_item.model"

export class DutyTaxServiceItemModel {
    ID: number
    dutyTaxID: number
    serviceID: number
    serviceItem?: DutyTaxItemModel
    fileNumber: string
    amountKH: number
    isActive: boolean
    createdDate: Date
    editing: boolean
}