import { Injectable } from '@angular/core';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { HttpClient } from '@angular/common/http';
import { BaseService } from '../base.service';
import { Router } from '@angular/router';
import { JWTHelper } from '../../utilities/jwt';
import { VoucherModel } from 'src/app/model/voucher.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';

@Injectable({
  providedIn: 'root'
})
export class VoucherService extends BaseService {

  constructor(
    private readonly http: HttpClient,
    router: Router,
    jwtService: JWTHelper,
  ) { super(router, jwtService); }

  saveVoucherRequest(voucherRequest: VoucherModel) {
    return this.http.post<ResponseBody<any>>(Api.saveVoucherRequest, voucherRequest);
  }

  getPaymentVoucherByID(id: number) {
    return this.http.get<ResponseBody<any>>(`${Api.getPaymentVoucherByID}/${id}`);
  }

  getPaymentVoucherList(filter: CriterialFilter) {
    return this.http.post<{ status: string; data: any[]; total: number }>(Api.getPaymentVoucherList, filter);
  }

  getPaymentVoucherListByFilter(filter: CriterialFilter) {
    return this.http.post<{ status: string; data: any[]; total: number }>(Api.getPaymentVoucherListByFilter, filter);
  }

  deleteVoucherByID(id: number) {
    return this.http.delete<ResponseBody<any>>(`${Api.deleteVoucherByID}/${id}`);
  }

  getPaymentVoucherBySearch(filter: CriterialFilter) {
    return this.http.post<{ status: string; data: any[]; total: number }>(Api.getPaymentVoucherBySearch, filter);
  }

  getVoucherEnterBatchReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getVoucherEnterBatchReport, filter);
  }

  getVoucherExpenseBatchReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getVoucherExpenseBatchReport, filter);
  }

  getVoucherSummaryReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getVoucherSummaryReport, filter);
  }

  updateVoucherStatus(voucherRequest: VoucherModel) {
    return this.http.put<ResponseBody<any>>(Api.updateVoucherStatus, voucherRequest);
  }

  updateVoucherServiceOrder(items: { ID: number; sortOrder: number }[]) {
    return this.http.put<ResponseBody<any>>(Api.updateVoucherServiceOrder, items);
  }

}
