import { CoaModel } from "./coa.model"
import { PreData } from "./pre.data"

export class BillingRateModel {
    ID: number
    coaID: number
    serviceModeID: Number
    serviceTypeID: Number
    Kh_name: string
    En_name: string
    Cost: number
    Description: string
    isActive: number = 1
    coa?: CoaModel 
    serviceMode?: PreData
    serviceType?: PreData
    createdDate: string
    editing:boolean = false
    modify_date: Date
    modify_by: string
    main_service: string
}