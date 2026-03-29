import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { CarrierModel } from 'src/app/model/carrier.model';
import { JWTHelper } from 'src/app/utilities/jwt';

@Injectable({
  providedIn: 'root'
})
export class CarrierService extends BaseService {

  constructor(
    private http: HttpClient,
    router: Router,
    jwtService: JWTHelper
  ) { super(router, jwtService); }

  getAllCarriers() {
    return this.http.post<ResponseBody<CarrierModel>>(Api.getAllCarriers, {});
  }

  getListCarriers(pageIndex: any, pageSize: any) {
    let json = { "pageIndex": pageIndex, "pageSize": pageSize };
    return this.http.post<ResponseBody<any>>(Api.getListCarriers, json);
  }

  getCarriersByID(id: number) {
    return this.http.get<ResponseBody<any>>(`${Api.getCarriersByID}/${id}`);
  }

  addCarrier(carrier: CarrierModel) {
    return this.http.post<ResponseBody<any>>(Api.addCarrier, carrier);
  }

  removeCarrier(ID: number) {
    return this.http.post<ResponseBody<CarrierModel>>(Api.removeCarrier, { ID: ID });
  }

  getCarrierByName(name: string) {
    return this.http.get<ResponseBody<any>>(`${Api.getCarrierByName}/${name}`);
  }

  importCarrier(rows: any[]) {
    return this.http.post<ResponseBody<any>>(Api.importCarrier, { rows });
  }
}
