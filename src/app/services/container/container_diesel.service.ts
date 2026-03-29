import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';
import { ContainerDieselModel } from 'src/app/model/container_diesel.model';

@Injectable({
  providedIn: 'root'
})
export class DieselService extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveContainerDiesel(diesel: ContainerDieselModel) {
    return this.http.post<ResponseBody<any>>(Api.saveContainerDiesel, diesel);
  }

  getDieselByContainerID(id: number) {
    return this.http.get<ResponseBody<any>>(`${Api.getDieselByContainerID}/${id}`);
  }

  deleteDieselByID(id: number) {
    return this.http.delete<ResponseBody<any>>(`${Api.deleteDieselByID}/${id}`);
  }

}
