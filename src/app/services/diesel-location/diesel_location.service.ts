import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';
import { DieselLocationModel } from 'src/app/model/diesel_location.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';

@Injectable({
  providedIn: 'root'
})
export class DieselLocationService extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveDieselLocation(dieselLocation: DieselLocationModel) {
    return this.http.post<ResponseBody<any>>(Api.saveDieselLocation, dieselLocation);
  }

  getDieselLocationByID(id: number) {
    return this.http.get<ResponseBody<any>>(`${Api.getDieselLocationByID}/${id}`);
  }

  getDieselLocationByFilter(location: string) {
    return this.http.get<ResponseBody<any>>(`${Api.getDieselLocationByFilter}/${location}`);
  }

  getAllDieselLocationList() {
    return this.http.get<ResponseBody<any>>(Api.getAllDieselLocationList);
  }

  getDieselLocationList(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getDieselLocationList, filter);
  }

  getCountDieselLocation() {
    return this.http.get<ResponseBody<any>>(Api.getCountDieselLocation);
  }

  deleteDieselLocationByID(id: number) {
    return this.http.delete<ResponseBody<any>>(`${Api.deleteDieselLocationByID}/${id}`);
  }

}
