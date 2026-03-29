import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BaseService } from '../base.service';
import { Api } from '../../utilities/api';
import { ResponseBody } from '../../utilities/responsebody';
import { Router } from '@angular/router';
import { JWTHelper } from 'src/app/utilities/jwt';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';

@Injectable({
  providedIn: 'root'
})
export class DashboardService   extends BaseService {

  constructor(private http:HttpClient, router: Router,jwtService: JWTHelper) { super(router,jwtService); }


   getCountDataInMonth(filter: CriterialFilter){
     return this.http.post<ResponseBody<any>>(Api.getCountDataInMonth, filter)
   }

   getCountBookingStatusInMonth(filter: CriterialFilter){
    return this.http.post<ResponseBody<any>>(Api.getCountBookingStatusInMonth, filter)
  }

  getCountMonthlyBooking(filter: CriterialFilter){
    return this.http.post<ResponseBody<any>>(Api.getCountMonthlyBooking, filter)
  }

  // billing dashboard report
  getCountBillingStatusInMonth(filter: CriterialFilter){
    return this.http.post<ResponseBody<any>>(Api.getCountBillingStatusInMonth, filter)
  }


}
