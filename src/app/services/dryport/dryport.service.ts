import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';
import { DryPortModel } from 'src/app/model/dryport.model';

@Injectable({
  providedIn: 'root'
})
export class DryportService extends BaseService {
  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveDryPort(dryPort: DryPortModel) {
    return this.http.post<ResponseBody<any>>(Api.saveDryPort, dryPort);
  }

  getAllDryPortList() {
    return this.http.post<ResponseBody<any>>(Api.getAllDryPortList, {});
  }

  getDryPortList(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getDryPortList, filter);
  }

  getCountDryPort() {
    return this.http.post<ResponseBody<any>>(Api.getCountDryPort, {});
  }

  getDryPortByID(id: number) {
    return this.http.get<ResponseBody<any>>(`${Api.getDryPortByID}/${id}`);
  }

  getDryPortByName(name: string) {
    return this.http.get<ResponseBody<any>>(`${Api.getDryPortByName}/${name}`);
  }

  removeDryPortByID(id: number) {
    return this.http.delete<ResponseBody<any>>(`${Api.removeDryPortByID}/${id}`);
  }

}
