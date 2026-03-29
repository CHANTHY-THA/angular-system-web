import { BookingModel } from "./booking.model";
import { PortalServiceModel } from "./portal_service.model";
import { PreData } from "./pre.data";
import { UserModel } from "./user.model";

export class PartnerPortalModel {
  ID: number;
  userID: number;
  operationID: number;
  approveID: number;
  completeID: number;
  bookingID: number;
  portalStatusID: number;
  CKSNFile: string;
  remark: string;
  title: string;
  rejectNo: number;
  existNo: number;
  amount: number;
  memo: string;
  containerSize: string;
  isActive: boolean = true;
  modify_by: string;
  created_date: Date;
  modify_date: Date;
  submit_date: Date;
  clearance_date: Date;
  approve_date: Date;
  complete_date: Date;
  portalServiceItem?: PortalServiceModel[] = [];
  booking: BookingModel;
  portalStatus: PreData;
  user: UserModel;
  operation: UserModel;
  approveBy: UserModel;
  isDownload: boolean;
  isEdit: boolean;
}
