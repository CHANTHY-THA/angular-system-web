import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BaseService } from './base.service';
import { ResponseBody } from '../utilities/responsebody';
import { Api } from '../utilities/api';
import { JWTHelper } from '../utilities/jwt';

@Injectable({
  providedIn: 'root'
})
export class ReportService extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  getBookingsReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBookingsReport, filter);
  }

  getEmptyReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getEmptyReport, filter);
  }

  getEIRReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getEIRReport, filter);
  }

  getConsoleReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getConsoleReport, filter);
  }

  getExportConsoleReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getExportConsoleReport, filter);
  }

  getExportLadenDailyReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getExportLadenDailyReport, filter);
  }

  // getGenerateCKSNCode(ext){

  //   return this.http.post<ResponseBody<any>>(Api.getGenerateCKSNCode,{"ext":ext})
  // }

}
