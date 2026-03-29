import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ResponseBody } from '../../utilities/responsebody';
import { TruckModel } from '../../model/truck.model';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';

@Injectable({
  providedIn: 'root'
})
export class TruckService extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  getListTruckByDriver(groupID: any) {
    // let session = new SessionManagement();
    // session.getUID()
    let json = { groupID: groupID }
    return this.http.post<ResponseBody<TruckModel>>(Api.getListTruckByDriver, json)
  }

  getAllTruck() {
    return this.http.post<ResponseBody<TruckModel>>(Api.getAllTruck, {})
  }

  getTruckList(filter: CriterialFilter) {
    return this.http.post<ResponseBody<TruckModel>>(Api.getTruckList, filter);
  }

  getCountTrucks() {
    return this.http.post<ResponseBody<any>>(Api.getCountTrucks, {});
  }

  saveTruck(json: TruckModel) {
    return this.http.post<ResponseBody<TruckModel>>(Api.saveTruck, json)
  }

  getTruckByPlateNo(plateNo: string) {
    return this.http.get<ResponseBody<TruckModel>>(`${Api.getTruckByPlateNo}/${plateNo}`);
  }

  getTruckByID(id: number) {
    return this.http.get<ResponseBody<any>>(`${Api.getTruckByID}/${id}`);
  }

  removeTruck(id: number) {
    return this.http.delete<ResponseBody<any>>(`${Api.removeTruck}/${id}`);
  }

}
