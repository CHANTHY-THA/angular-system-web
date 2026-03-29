import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BaseService } from '../base.service';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';

@Injectable({
  providedIn: 'root'
})
export class ThcPredataService extends BaseService {
  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveThcPredata(thcPredata: any) {
    return this.http.post<ResponseBody<any>>(Api.saveThcPredata, thcPredata)
  }

  getThcPredataList(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getThcPredataList, filter)
  }

  getAllThcPredataList() {
    return this.http.post<ResponseBody<any>>(Api.getAllThcPredataList, {})
  }

  getCountThcPredata(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getCountThcPredata, filter)
  }

  getThcPredataByID(thcpredataID: number) {
    return this.http.post<ResponseBody<any>>(Api.getThcPredataByID, { "thcpredataID": thcpredataID })
  }

  removeThcePredata(thcpredataID: number) {
    return this.http.post<ResponseBody<any>>(Api.removeThcePredata, { "thcpredataID": thcpredataID })
  }

  getThcPredataByName(name: any) {
    return this.http.post<ResponseBody<any>>(Api.getThcPredataByName, { "name": name })
  }

}
