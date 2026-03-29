import { filter } from 'rxjs/operators';
import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { GroupModel } from '../../model/group.model';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { Router } from '@angular/router';
import { PageModel } from 'src/app/model/page.model';
import { JWTHelper } from 'src/app/utilities/jwt';

@Injectable({
  providedIn: 'root'
})
export class GroupService extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  getGroupByDepartmentID(departmentID: number) {
    return this.http.post<ResponseBody<GroupModel>>(Api.getGroupByDepartmentID, { departmentID })
  }

  getPermissionByGroupID(groupID) {
    return this.http.post<ResponseBody<GroupModel>>(Api.getPermissionByGroupID, { groupID: groupID })
  }

  getListGroup(pageIndex, pageSize) {
    let json = { "pageIndex": pageIndex, "pageSize": pageSize }
    return this.http.post<ResponseBody<GroupModel>>(Api.getListGroups, json)
  }

  getCountGroups() {
    return this.http.post<ResponseBody<any>>(Api.getCountGroups, {})
  }

  addGroup(group: GroupModel) {
    return this.http.post<ResponseBody<any>>(Api.addGroup, group)
  }

  getAllPages() {
    let json = {}
    return this.http.post<ResponseBody<any>>(Api.getAllPages, json)
  }

  savePage(page: PageModel) {
    return this.http.post<ResponseBody<any>>(Api.savePage, page)
  }

  getGroupByName(name: string) {
    return this.http.get<ResponseBody<any>>(`${Api.getGroupByName}/${name}`);
  }

  deleteGroup(ID: number) {
    return this.http.delete<ResponseBody<any>>(`${Api.deleteGroup}/${ID}`);
  }

}
