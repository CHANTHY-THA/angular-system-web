import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { BillingModuleRequest } from 'src/app/model/billing.model';

@Injectable({
  providedIn: 'root'
})
export class BillingService extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveBillingRequest(billing: any) {
    return this.http.post<ResponseBody<any>>(Api.saveBillingRequest, billing)
  }

  getBillingRequestList(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getBillingRequestList, filter)
  }

  getBillingRequestByID(billingID: number) {
    return this.http.post<ResponseBody<any>>(Api.getBillingRequestByID, { "billingID": billingID })
  }

  getBillingRequestByIDs(ids: number[]) {
    return this.http.post<ResponseBody<any>>(Api.getBillingRequestByIDs, { ids })
  }

  getBillingRequestByBookingID(id: number) {
    return this.http.get<ResponseBody<any>>(`${Api.getBillingRequestByBookingID}/${id}`);
  }

  getBillingRequestByFilter(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getBillingRequestByFilter, filter)
  }

  getBillingRequestByFile(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getBillingRequestByFile, filter)
  }

  getBillingInvoice(billing: any) {
    return this.http.post<ResponseBody<any>>(Api.getBillingInvoice, billing)
  }

  removeBilling(billing: any) {
    return this.http.post<ResponseBody<any>>(Api.removeBilling, billing)
  }

  transferInvoiceNo(billing: any) {
    return this.http.post<ResponseBody<any>>(Api.transferInvoiceNo, billing)
  }

  onUpdateJobNumber(billing: any) {
    return this.http.post<ResponseBody<any>>(Api.onUpdateJobNumber, billing)
  }

  //get billing report
  getBillingARControlReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBillingARControlReport, filter)
  }

  getBillingInvoicePostingReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBillingInvoicePostingReport, filter)
  }

  getBillingInvoiceStatusReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBillingInvoiceStatusReport, filter)
  }

  getBillingReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBillingReport, filter)
  }

  getBillingDetailReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBillingDetailReport, filter)
  }

  getBillingSOAReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBillingSOAReport, filter)
  }

  updateBillingStatusByID(billing: any) {
    return this.http.post<ResponseBody<any>>(Api.updateBillingStatusByID, billing)
  }

  updateBillingStatus(billing: any) {
    return this.http.post<ResponseBody<any>>(Api.updateBillingStatus, billing)
  }

  getBillingPreviousMonthInvoice(billing: any) {
    return this.http.post<ResponseBody<any>>(Api.getBillingPreviousMonthInvoice, billing)
  }

  saveDataImportBillingRequest(data: any) {
    return this.http.post<any>(Api.saveDataImportBillingRequest, data);
  }

  onUpdateRejectBilling(billing: BillingModuleRequest) {
    return this.http.put<any>(Api.onUpdateRejectBilling, billing);
  }

  getRequestRejectBillingList(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getRequestRejectBillingList, filter);
  }

  getCountRequestRejectBilling(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getCountRequestRejectBilling, filter);
  }

}
