import { filter } from 'rxjs/operators';
import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { CoaModel } from 'src/app/model/coa.model';

@Injectable({
  providedIn: 'root'
})
export class CoaService extends BaseService {
  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveCoa(coa: CoaModel) {
    return this.http.post<ResponseBody<any>>(Api.saveCoa, coa);
  }

  getAllCoas() {
    return this.http.post<ResponseBody<any>>(Api.getAllCoas, {});
  }

  getCoaList(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getCoaList, filter);
  }

  getCountCoa() {
    return this.http.post<ResponseBody<any>>(Api.getCountCoa, {});
  }

  getCoaByFilter(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getCoaByFilter, filter);
  }

  getCoaByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.getCoaByID, { "ID": ID });
  }

  getCoaByAccountCode(code) {
    return this.http.post<ResponseBody<any>>(Api.getCoaByAccountCode, { "code": code });
  }

  removeCoaByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.removeCoaByID, { "ID": ID });
  }

  importCoa(rows: any[]) {
    return this.http.post<ResponseBody<any>>(Api.importCoa, { rows });
  }
}
