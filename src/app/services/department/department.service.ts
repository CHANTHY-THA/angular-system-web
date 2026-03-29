import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { DepartmentModel } from '../../model/department.model';
import { Router } from '@angular/router';
import { JWTHelper } from 'src/app/utilities/jwt';

@Injectable({
  providedIn: 'root'
})
export class DepartmentService extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  getAllListDepartments() {
    return this.http.post<ResponseBody<DepartmentModel>>(Api.getAllListDepartments, {});
  }

  getListDepartment(pageIndex, pageSize) {
    return this.http.post<ResponseBody<DepartmentModel>>(Api.getListDepartment, { "pageIndex": pageIndex, "pageSize": pageSize });
  }

  getCountDepartment() {
    return this.http.post<ResponseBody<any>>(Api.getCountDepartment, {});
  }

  addDepartment(dep: DepartmentModel) {
    return this.http.post<ResponseBody<DepartmentModel>>(Api.addDepartment, dep);
  }

  getDepartmentByName(name: string) {
    return this.http.get<ResponseBody<any>>(`${Api.getDepartmentByName}/${name}`);
  }

  deleteDepartmentByID(ID: number) {
    return this.http.delete<ResponseBody<any>>(`${Api.deleteDepartmentByID}/${ID}`);
  }

}
