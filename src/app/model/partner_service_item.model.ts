import { CoaModel } from "./coa.model"

export class PortalServiceItemModel {
    ID: number
    coaID: number
    Coa_code: string
    Kh_name: string
    En_name: string
    Cost: number
    type: string
    Description: string
    isActive: number
    coa?: CoaModel 
    coacode: string
    createdDate: string
    editing:boolean = false
}