import { ServiceContainerModel } from "./billing_service_container.model"
import { BillingRateModel } from "./rate_list.model"

export class RateServiceModel {
    ID: number
    rateID: number
    billingID: number
    templateID: number
    quantity: number
    Cost: number = 0
    Description: string
    isActive: number
    createdDate: Date
    editing: boolean = false
    Type: number
    ratesBilling?: BillingRateModel
    isFlexible: boolean = false
    vatAmount: number = 0
    serviceContainer?: ServiceContainerModel[] = [];
    sortOrder: number = 0;
}