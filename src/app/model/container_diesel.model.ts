import { BookingModel } from "./booking.model";
import { DieselLocationModel } from "./diesel_location.model";
import { PreData } from "./pre.data";

export class ContainerDieselModel {
  ID: number;
  containerID: number;
  bookingID: number;
  locationID: number;
  statusID: number;
  paidByID: number;
  CKSNFile: string;
  litter: number;
  extraLitter: number;
  totalLitter: number;
  unitPrice: number;
  totalPrice: number;
  remark: string;
  isActive: boolean = true;
  date: Date;
  createdDate: Date;
  paidDate?: Date;
  createdBy: number
  modifiedDate?: Date;
  modifiedBy?: number;
  editing: boolean = false;
  booking?: BookingModel;
  dieselLocation?: DieselLocationModel;
  status?: PreData;
}
