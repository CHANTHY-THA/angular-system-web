import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BaseService } from '../base.service';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { PortModel } from '../../model/port.model';
import { JWTHelper } from 'src/app/utilities/jwt';

@Injectable({
  providedIn: 'root'
})

export class PortService extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  getPortList(portType) {
    return this.http.post<ResponseBody<PortModel>>(Api.getPortList, { "portType": portType })
  }

  getPortByCountryList(filter: any) {
    return this.http.post<ResponseBody<PortModel>>(Api.getPortByCountryList, filter)
  }

  getPortListWithSize(pageIndex, pageSize) {
    return this.http.post<ResponseBody<PortModel>>(Api.getPortListWithSize, { "pageSize": pageSize, "pageIndex": pageIndex })
  }

  getPortByID(ID) {
    return this.http.post<ResponseBody<PortModel>>(Api.getPortByID, { "ID": ID })
  }

  addPort(port: PortModel) {
    return this.http.post<ResponseBody<PortModel>>(Api.addPort, port)
  }

  getCountPorts() {
    return this.http.post<ResponseBody<any>>(Api.getCountPorts, {})
  }

  getPortByName(name) {
    return this.http.post<ResponseBody<PortModel>>(Api.getPortByName, { "name": name })
  }

}
