import { BusinessPartnerModel } from './businesspartner.model';
export class TruckModel {
     ID: number
     plateNo: string
     model: string
     weight: number
     assetOf: any
     created: Date
     status: number
     bizID: number
     bizPartner: BusinessPartnerModel
}