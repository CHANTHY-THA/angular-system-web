import { BookingModel } from "./booking.model";

export class SubBookingModel {
   ID:number;
   billingID:number;
   bookingID:number;
   createDate:String;
   modify_date: Date;
   isActive:number;
   billing_SubBooking?: BookingModel;
}