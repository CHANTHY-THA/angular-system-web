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
export class ExchangeRateService extends BaseService {

  constructor(private http: HttpClient, router: Router,jwtService: JWTHelper) { super(router,jwtService); }

  saveExchangeRate(exchangerate: any) {
    return this.http.post<ResponseBody<any>>(Api.saveExchangeRate, exchangerate)
  }

  getExchangeRateList() {
    return this.http.post<ResponseBody<any>>(Api.getExchangeRateList, {})
  }

  // getCountExchangeRateService() {
  //   return this.http.post<ResponseBody<any>>(Api.getCountRateService, {})
  // }

  getExchangeRateByID(exchangerateID: number) {
    return this.http.post<ResponseBody<any>>(Api.getExchangeRateByID, { exchangerateID: exchangerateID })
  }

  removeExchangeRate(exchangerateID: number) {
    return this.http.post<ResponseBody<any>>(Api.removeExchangeRate, { exchangerateID: exchangerateID })
  }

}
