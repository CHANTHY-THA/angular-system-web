import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';
import { ContainerCostModel } from 'src/app/model/container_cost.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';

@Injectable({
  providedIn: 'root'
})
export class CostService extends BaseService {
  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveContainerCost(cost: ContainerCostModel) {
    return this.http.post<ResponseBody<any>>(Api.saveContainerCost, cost);
  }

  saveContainerCostMultiple(containerList: ContainerCostModel[]) {
    return this.http.post<ResponseBody<any>>(Api.saveContainerCostMultiple, containerList);
  }

  getContainerCostByID(id: number) {
    return this.http.get<ResponseBody<any>>(`${Api.getContainerCostByID}/${id}`);
  }

  getCostByContainerID(id: number) {
    return this.http.get<ResponseBody<any>>(`${Api.getCostByContainerID}/${id}`);
  }

  getListContainerCost(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getListContainerCost, filter);
  }

  getCountContainerCost(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getCountContainerCost, filter);
  }

  getCountContainerCostFilter(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getCountContainerCostFilter, filter);
  }

  getContainerCostBySearch(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getContainerCostBySearch, filter);
  }

  onUpdateContainerCostStatus(cost: ContainerCostModel) {
    return this.http.put<ResponseBody<any>>(Api.onUpdateContainerCostStatus, cost);
  }

  removeContainerCostByID(id: number) {
    return this.http.delete<ResponseBody<any>>(`${Api.removeContainerCostByID}/${id}`);
  }

  getContainerCostByFilter(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getContainerCostByFilter, filter);
  }

}
