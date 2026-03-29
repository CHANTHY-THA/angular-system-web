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
export class Service_Operation extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveServiceOperation(serviceoperation: any) {
    return this.http.post<ResponseBody<any>>(Api.saveServiceOperation, serviceoperation)
  }

  getListserviceOperations(pageIndex: any, pageSize: any) {
    let json = { "pageIndex": pageIndex, "pageSize": pageSize }
    return this.http.post<ResponseBody<any>>(Api.getListserviceOperations, json)
  }

  getCountServiceOperations() {
    return this.http.post<ResponseBody<any>>(Api.getCountServiceOperations, {})
  }

  getAllListserviceOperations() {
    return this.http.post<ResponseBody<any>>(Api.getAllListserviceOperations, {})
  }

  getServiceOperationByID(sopID) {
    return this.http.post<ResponseBody<any>>(Api.getServiceOperationByID, { sopID: sopID })
  }

  getServiceOperationByName(serviceName) {
    return this.http.post<ResponseBody<any>>(Api.getServiceOperationByName, serviceName)
  }

  removeServiceOperation(sopID) {
    return this.http.post<ResponseBody<any>>(Api.removeServiceOperation, { sopID: sopID })
  }
}
