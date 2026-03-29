import { BookingModel } from "./booking.model";
import { CustomerModel } from "./customer.model";

export class CustomerExpenseModel {
    ID: number;
    name: string;
    customerID: number;
    bookingID: number;
    isExpense: boolean;
    isThc: boolean;
    isActive: number;
    createdDate: Date;
    modifyDate: Date;
    customer?: CustomerModel;
    booking?: BookingModel;
}
