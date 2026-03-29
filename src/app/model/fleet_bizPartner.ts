import { ContainerModel } from "./container.model"
import { PreData } from "./pre.data"

export class FleetBizPartnerModel {
    ID: number
    containerNo: string
    CKSNFile: string
    containerID: number
    container?: ContainerModel
    statusID: number
    status?: PreData
    plateNo: string
    driverTel: string
    driverName: string
    modify_by: string
    createdDate: Date
    modifyDate: Date
    isActive: number = 1
    description: string
    editing: boolean = false
    serviceID: string
}