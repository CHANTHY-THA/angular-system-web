import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';

@Injectable({
  providedIn: 'root'
})
export class ServiceBilling extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveBillingRate(rate: any) {
    return this.http.post<ResponseBody<any>>(Api.saveBillingRate, rate)
  }

  getListBillingRate(json) {
    return this.http.post<ResponseBody<any>>(Api.getListBillingRate, json)
  }

  getCountRateService() {
    return this.http.post<ResponseBody<any>>(Api.getCountRateService, {})
  }

  getAllListRateservice() {
    return this.http.post<ResponseBody<any>>(Api.getAllListRateservice, {})
  }

  getRateByID(rateID) {
    return this.http.post<ResponseBody<any>>(Api.getRateByID, { rateID: rateID })
  }

  getBillingServiceByName(filter) {
    return this.http.post<ResponseBody<any>>(Api.getBillingServiceByName, filter)
  }

  removeBillingServiceByID(filter) {
    return this.http.post<ResponseBody<any>>(Api.removeBillingServiceByID, filter)
  }

  saveDataImportBilling(filter) {
    return this.http.post<ResponseBody<any>>(Api.saveDataImportBilling, filter)
  }
}
