import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';

@Injectable({
  providedIn: 'root'
})
export class BillingDepositService extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveBillingDeposit(billingDeposit: any) {
    return this.http.post<ResponseBody<any>>(Api.saveBillingDeposit, billingDeposit)
  }

  getBillingDepositList(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getBillingDepositList, filter)
  }

  getCountBillingDeposit(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getCountBillingDeposit, filter)
  }

  getBillingDepositByID(depositID: number) {
    return this.http.post<ResponseBody<any>>(Api.getBillingDepositByID, { "depositID": depositID })
  }

  getBillingDepositByCKSNFile(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBillingDepositByCKSNFile, filter)
  }

  removeBillingDeposit(deposit: any) {
    return this.http.post<ResponseBody<any>>(Api.removeBillingDeposit, deposit)
  }

  saveDataCustomerDepositImport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.saveDataCustomerDepositImport, filter)
  }

  getBillingDepositReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBillingDepositReport, filter)
  }

}
