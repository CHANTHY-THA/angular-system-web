import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { JWTHelper } from 'src/app/utilities/jwt';
import { SessionManagement } from 'src/app/utilities/session_management';
import { PartnerPortalModel } from 'src/app/model/partnerPortal.model';

@Injectable({
  providedIn: 'root'
})
export class PartnerPortalService extends BaseService {

  constructor(
    private readonly http: HttpClient,
    private readonly session: SessionManagement,
    router: Router,
    jwtService: JWTHelper,
  ) { super(router, jwtService); }

  getPartnerPortalListInBooking(filter: CriterialFilter) {
    const headers = new HttpHeaders({ 'X-Use-Token': this.session.getAcTokenPortal() });
    return this.http.post<ResponseBody<any>>(Api.getPartnerPortalListInBooking, filter, { headers });
  }

  getPortalRequestByFile(filter: CriterialFilter) {
    const headers = new HttpHeaders({ 'X-Use-Token': this.session.getAcTokenPortal() });
    return this.http.post<ResponseBody<any>>(Api.getPortalRequestByFile, filter, { headers });
  }

  getPartnerPortalByID(id: number) {
    const headers = new HttpHeaders({ 'X-Use-Token': this.session.getAcTokenPortal() });
    return this.http.get<ResponseBody<any>>(`${Api.getPartnerPortalByID}/${id}`, { headers });
  }

  getPartnerPortalByFilter(filter: CriterialFilter) {
    const headers = new HttpHeaders({ 'X-Use-Token': this.session.getAcTokenPortal() });
    return this.http.post<ResponseBody<any>>(Api.getPartnerPortalByFilter, filter, { headers });
  }

  getCountPartnerPortalByFilter(filter: CriterialFilter) {
    const headers = new HttpHeaders({ 'X-Use-Token': this.session.getAcTokenPortal() });
    return this.http.post<ResponseBody<any>>(Api.getCountPartnerPortalByFilter, filter, { headers });
  }

  updatePartnerPortalStatus(partner: PartnerPortalModel) {
    const headers = new HttpHeaders({ 'X-Use-Token': this.session.getAcTokenPortal() });
    return this.http.put<ResponseBody<any>>(Api.updatePartnerPortalStatus, partner, { headers });
  }

  getPartnerPortalStatus(criterial: any) {
    const headers = new HttpHeaders({ 'X-Use-Token': this.session.getAcTokenPortal() });
    return this.http.post<ResponseBody<any>>(Api.getPartnerPortalStatus, { "criterial": criterial }, { headers });
  }

  getPartnerUserList(filter: any) {
    const headers = new HttpHeaders({ 'X-Use-Token': this.session.getAcTokenPortal() });
    return this.http.post<ResponseBody<any>>(Api.getPartnerUserList, filter, { headers });
  }

  getEnterBatchPartnerReport(filter: any) {
    const headers = new HttpHeaders({ 'X-Use-Token': this.session.getAcTokenPortal() });
    return this.http.post<ResponseBody<any>>(Api.getEnterBatchPartnerReport, filter, { headers });
  }

  getPartnerPortalOffice() {
    const headers = new HttpHeaders({ 'X-Use-Token': this.session.getAcTokenPortal() });
    return this.http.post<ResponseBody<any>>(Api.getPartnerPortalOffice, {}, { headers });
  }

  getExpensePartnerReport(filter: any) {
    const headers = new HttpHeaders({ 'X-Use-Token': this.session.getAcTokenPortal() });
    return this.http.post<ResponseBody<any>>(Api.getExpensePartnerReport, filter, { headers });
  }

  saveDataImportPartnerRequest(data: any) {
    const headers = new HttpHeaders({ 'X-Use-Token': this.session.getAcTokenPortal() });
    return this.http.post<any>(Api.saveDataImportPartnerRequest, data, { headers });
  }

}
