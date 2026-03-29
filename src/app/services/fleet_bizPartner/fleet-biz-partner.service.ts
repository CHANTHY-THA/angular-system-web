import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { Api } from '../../utilities/api';
import { ResponseBody } from '../../utilities/responsebody';
import { JWTHelper } from 'src/app/utilities/jwt';
import { FleetBizPartnerModel } from 'src/app/model/fleet_bizPartner';

@Injectable({
  providedIn: 'root'
})
export class FleetBizPartnerService extends BaseService {

  constructor(
    private http: HttpClient,
    router: Router,
    jwtService: JWTHelper
  ) { super(router, jwtService); }

  onSaveFleetBizPartner(fleetBiz: FleetBizPartnerModel) {
    return this.http.post<ResponseBody<any>>(Api.onSaveFleetBizPartner, fleetBiz);
  }

  onUpdateFleetBizPartner(fleetBiz: FleetBizPartnerModel) {
    return this.http.post<ResponseBody<any>>(Api.onUpdateFleetBizPartner, fleetBiz);
  }

  getFleetBizPartnerList(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getFleetBizPartnerList, filter);
  }

  getFleetBizPartnerByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.getFleetBizPartnerByID, { ID: ID });
  }

  removeFleetBizPartnerByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.removeFleetBizPartnerByID, { ID: ID });
  }

  getFleetBizPartnerBySearch(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getFleetBizPartnerBySearch, filter);
  }

  getFleetBizPartnerByFilter(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getFleetBizPartnerByFilter, filter);
  }

  checkDataExist(fleetBiz: FleetBizPartnerModel) {
    return this.http.post<ResponseBody<any>>(Api.checkDataExist, fleetBiz);
  }
}
