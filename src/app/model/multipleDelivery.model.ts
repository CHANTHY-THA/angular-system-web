import { PreData } from './pre.data';
export class MultipleDelivery{
    ID:Number
    contactName:String
    phoneContact:String
    address:String
    containerID:Number
    deliveryDate:Date
    key:string
    deliveryStatusID:Number
    deliveryStatus:PreData
    isActive:Number
    createDate:Date
    editing:boolean = false
    latitude:number
    longitude:number
}