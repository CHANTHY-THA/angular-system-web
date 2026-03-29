import { ContainerModel } from "./container.model"
import { RateServiceModel } from "./rate_service.model"

export class ServiceContainerModel {
    ID: number
    serviceID: number
    containerID: number
    isActive: number
    createdDate: Date
    service?: RateServiceModel
    container?: ContainerModel
}