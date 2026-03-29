import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { BookingModel } from '../../model/booking.model';
import { CriterialFilter } from '../../model/filter/criterialFilter';
import { SessionManagement } from '../../utilities/session_management';
import { JWTHelper } from 'src/app/utilities/jwt';

@Injectable({
  providedIn: 'root'
})
export class BookingService extends BaseService {
  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  // saveBooking(booking:BookingModelRequest){
  saveBooking(booking: any) {
    return this.http.post<ResponseBody<any>>(Api.saveBooking, booking)
  }

  updateBookingStatus(bookingID, statusID) {
    return this.http.post<ResponseBody<any>>(Api.updateBookingStatus, { bookingID: bookingID, statusID: statusID })
  }

  getListBookings(filter: CriterialFilter) {
    return this.http.post<ResponseBody<BookingModel>>(Api.getListBookings, filter)
  }

  getCountBookings(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getCountBookings, filter)
  }

  getBookingByCKSNNo(filter: CriterialFilter) {
    return this.http.post<ResponseBody<BookingModel>>(Api.getBookingByCKSNNo, filter)
  }

  getBookingByCKSNNoExpense(filter: CriterialFilter) {
    return this.http.post<ResponseBody<BookingModel>>(Api.getBookingByCKSNNoExpense, filter)
  }

  getBookingCKSNNo(bookingStatusID) {
    return this.http.post<ResponseBody<BookingModel>>(Api.getBookingCKSNNo, { bookingStatusID })
  }

  // filter by createdDate of cksnfile
  getBookingExpenseCKSNNo(filter: any) {
    return this.http.post<ResponseBody<BookingModel>>(Api.getBookingExpenseCKSNNo, filter);
  }

  getBookingByID(bookingID) {
    return this.http.post<ResponseBody<any>>(Api.getBookingByID, { bookingID: bookingID })
  }

  getBookingContainerByID(bookingID: number) {
    return this.http.post<ResponseBody<any>>(Api.getBookingContainerByID, { bookingID: bookingID })
  }

  getBookingUserByID(bookingID) {
    return this.http.post<ResponseBody<any>>(Api.getBookingUserByID, { bookingID: bookingID })
  }

  updateBookingOperation(booking) {
    return this.http.post<ResponseBody<any>>(Api.updateBookingOperation, booking)
  }

  removeBooking(bookingID) {
    let session = new SessionManagement()
    return this.http.post<ResponseBody<any>>(Api.removeBooking, { bookingID: bookingID, userID: session.getUID() })
  }

  getBookingsReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBookingsReport, filter);
  }

  getBookingsReportsamary(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBookingsReport, filter);
  }

  getBookingStatusFilter(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBookingStatusFilter, filter);
  }

  getNewbookingReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getNewbookingReport, filter);
  }

  getNewBooking(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getNewBooking, filter);
  }

  getCountBookingDetail(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getCountBookingDetail, filter)
  }

  getCountNotBillingDetail(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getCountNotBillingDetail, filter)
  }

  getBookingListDetail(filter: CriterialFilter) {
    return this.http.post<ResponseBody<BookingModel>>(Api.getBookingListDetail, filter)
  }

  getNotBillingListDetail(filter: CriterialFilter) {
    return this.http.post<ResponseBody<BookingModel>>(Api.getNotBillingListDetail, filter)
  }

  getBookingsDetailReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBookingsDetailReport, filter)
  }

  getNotBillingReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getNotBillingReport, filter)
  }

  getBookingByFileBilling(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBookingByFileBilling, filter)
  }

  getBookingByFileDutyTax(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBookingByFileDutyTax, filter)
  }

  getBookingByFileVoucher(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBookingByFileVoucher, filter)
  }

  getBookingPartnerByID(ID: number) {
    return this.http.post<ResponseBody<BookingModel>>(Api.getBookingPartnerByID, { ID });
  }

}
