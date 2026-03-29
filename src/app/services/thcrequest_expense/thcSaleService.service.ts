import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BaseService } from '../base.service';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { ThcSaleServiceModel } from 'src/app/model/thcSaleService.model';

@Injectable({
  providedIn: 'root'
})
export class ThcSaleService extends BaseService {
  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveThcService(thcService: ThcSaleServiceModel) {
    return this.http.post<ResponseBody<any>>(Api.saveThcService, thcService)
  }

  getAllThcServiceList() {
    return this.http.post<ResponseBody<any>>(Api.getAllThcServiceList, {})
  }

  getThcServiceList(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getThcServiceList, filter)
  }

  getCountThcService() {
    return this.http.post<ResponseBody<any>>(Api.getCountThcService, {})
  }

  getThcServiceByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.getThcServiceByID, { "ID": ID })
  }

  removeThcServiceByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.removeThcServiceByID, { "ID": ID })
  }

  getThcServiceByFilter(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getThcServiceByFilter, filter)
  }

}
