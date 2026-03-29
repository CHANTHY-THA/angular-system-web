import { CustomerModel } from "./customer.model";

export class SubCustomerModel {
   ID:number;
   customerID:number;
   customerTypeID:number;
   bookingID:number;
   createDate:String;
   modify_date: Date
   subcustom?: CustomerModel
   isActive:number

}