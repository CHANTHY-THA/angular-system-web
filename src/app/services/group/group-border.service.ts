import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { Router } from '@angular/router';
import { JWTHelper } from 'src/app/utilities/jwt';
import { GroupBorderModel } from 'src/app/model/group-border.model';

@Injectable({
  providedIn: 'root'
})
export class GroupBorderService extends BaseService {

  constructor(
    private readonly http: HttpClient,
    router: Router,
    jwtService: JWTHelper
  ) { super(router, jwtService); }

  addGroupBorder(group: GroupBorderModel) {
    return this.http.post<ResponseBody<any>>(Api.addGroupBorder, group)
  }

  getGroupBorderList(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getGroupBorderList, filter)
  }

  getListGroupBorder() {
    return this.http.get<ResponseBody<any>>(Api.getListGroupBorder, {})
  }

  getGroupBorderByName(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getGroupBorderByName, filter)
  }

  deleteGroupBorderByID(id: number) {
    return this.http.delete<ResponseBody<any>>(`${Api.deleteGroupBorderByID}/${id}`);
  }

}
