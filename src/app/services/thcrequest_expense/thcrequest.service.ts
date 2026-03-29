import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BaseService } from '../base.service';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { SessionManagement } from 'src/app/utilities/session_management';
import { UserModel } from 'src/app/model/user.model';
import { JWTHelper } from 'src/app/utilities/jwt';
import { ThcRequestModuleRequest } from 'src/app/model/thcRequest.model';

@Injectable({
  providedIn: 'root'
})
export class ThcRequestExpenseService extends BaseService {
  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveThcRequestExpense(thcexpense: any) {
    return this.http.post<ResponseBody<any>>(Api.saveThcRequestExpense, thcexpense)
  }

  getThcRequestExpenseList(filter: CriterialFilter) {
    let user = new SessionManagement().getLoginSession() as UserModel
    filter.groupID = user.group.ID
    filter.userID = user.ID
    return this.http.post<ResponseBody<any>>(Api.getThcRequestExpenseList, filter)
  }

  getCountThcRequest(filter: CriterialFilter) {
    let user = new SessionManagement().getLoginSession() as UserModel
    filter.groupID = user.group.ID
    filter.userID = user.ID
    return this.http.post<ResponseBody<any>>(Api.getCountThcRequest, filter)
  }

  getThcRequestExpenseByID(thcID) {
    return this.http.post<ResponseBody<any>>(Api.getThcRequestExpenseByID, { thcID: thcID })
  }

  getThcRequestByCKSNFile(filter: CriterialFilter) {
    let user = new SessionManagement().getLoginSession() as UserModel
    filter.groupID = user.group.ID
    filter.userID = user.ID
    return this.http.post<ResponseBody<any>>(Api.getThcRequestByCKSNFile, filter)
  }

  getThcRequestByFilter(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getThcRequestByFilter, filter)
  }

  getThcRequestByBookingID(id: number) {
    return this.http.get<ResponseBody<any>>(`${Api.getThcRequestByBookingID}/${id}`);
  }

  removeThceRequest(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.removeThceRequest, { ID: ID })
  }

  //=======Enter Bach Report=========
  getthcEnterBatchReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getthcEnterBatchReport, filter);
  }

  getthcExpenseSummaryReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getthcExpenseSummaryReport, filter);
  }

  getthcDepositContainerReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getthcDepositContainerReport, filter);
  }

  getThcRequestNotification(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getThcRequestNotification, filter);
  }

  updateNumOfexistThc(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.updateNumOfexistThc, filter);
  }

  updateThcRequestStatus(thcRequest: ThcRequestModuleRequest) {
    return this.http.post<ResponseBody<any>>(Api.updateThcRequestStatus, thcRequest);
  }
}
