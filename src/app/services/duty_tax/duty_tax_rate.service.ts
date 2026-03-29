import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';
import { DutyTaxRateModel } from 'src/app/model/duty_tax_rate.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';

@Injectable({
  providedIn: 'root'
})
export class DutyTaxRateService extends BaseService {
  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveDutyTaxRate(DutyTaxRate: DutyTaxRateModel) {
    return this.http.post<ResponseBody<any>>(Api.saveDutyTaxRate, DutyTaxRate)
  }

  getDutyTaxRateList(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getDutyTaxRateList, filter)
  }

  getCountDutyTaxRate() {
    return this.http.post<ResponseBody<any>>(Api.getCountDutyTaxRate, {})
  }

  getDutyTaxRateByID(id: number) {
    return this.http.post<ResponseBody<any>>(Api.getDutyTaxRateByID, { ID: id })
  }

  getDutyTaxRateByFilter(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getDutyTaxRateByFilter, filter)
  }

  getDutyTaxRateByDate(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getDutyTaxRateByDate, filter)
  }

  getLatestDutyTaxRate() {
    return this.http.get<ResponseBody<any>>(Api.getLatestDutyTaxRate, {})
  }

  deleteDutyTaxByID(id: number) {
    return this.http.post<ResponseBody<any>>(Api.deleteDutyTaxByID, { ID: id })
  }

}
