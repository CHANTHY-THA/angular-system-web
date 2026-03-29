import { ContainerModel } from "./container.model"
import { PreData } from "./pre.data"
import { ThcSaleServiceModel } from "./thcSaleService.model"

export class ThcRequestCarrierModel {
    ID: number
    thcRequestID: number
    serviceItemID: number
    containerID: number
    serviceItem?: ThcSaleServiceModel
    amount: number
    quantity: number
    isActive: number
    createdDate: Date
    editing: boolean = false
    containerSize: string
    container?: ContainerModel
    description?: PreData
}
