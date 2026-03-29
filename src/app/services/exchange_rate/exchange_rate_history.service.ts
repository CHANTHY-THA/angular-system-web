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
export class ExchangeRateHistoryService extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveExchangeHistory(exchangeHistory: any) {
    return this.http.post<ResponseBody<any>>(Api.saveExchangeHistory, exchangeHistory)
  }

  getExchangeHistoryList(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getExchangeHistoryList, filter)
  }

  getCountExchangeRateHistory(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getCountExchangeRateHistory, filter)
  }

  getExchangeRateByDate(dateFilter: any) {
    let json = { "dateFilter": dateFilter }
    return this.http.post<ResponseBody<any>>(Api.getExchangeRateByDate, json);
  }

  removeExchangeRateHistoryByID(id: number) {
    return this.http.delete<ResponseBody<any>>(`${Api.removeExchangeRateHistoryByID}/${id}`);
  }

}
