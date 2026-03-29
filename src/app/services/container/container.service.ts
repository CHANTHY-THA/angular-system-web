import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { CriterialFilter } from '../../model/filter/criterialFilter';
import { MultipleDelivery } from '../../model/multipleDelivery.model';
import { SessionManagement } from '../../utilities/session_management';
import { UserModel } from '../../model/user.model';
import { JWTHelper } from 'src/app/utilities/jwt';
import { ContainerModel } from 'src/app/model/container.model';

@Injectable({
  providedIn: 'root'
})
export class ContainerService extends BaseService {
  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveContainer(container) {
    return this.http.post<ResponseBody<any>>(Api.saveContainer, container)
  }

  saveTheContainer(container: ContainerModel) {
    return this.http.post<ResponseBody<any>>(Api.saveTheContainer, container)
  }

  saveMultiDrop(multiDelivery) {
    return this.http.post<ResponseBody<any>>(Api.saveMultiDelivery, multiDelivery)
  }

  getListContainers(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getListContainers, filter)
  }

  getContainerByName(filter: CriterialFilter) {
    let user = new SessionManagement().getLoginSession() as UserModel
    filter.groupID = user.group.ID
    filter.userID = user.ID
    return this.http.post<ResponseBody<any>>(Api.getContainerByName, filter)
  }

  getContainerByID(containerID: number) {
    return this.http.post<ResponseBody<any>>(Api.getContainerByID, { "containerID": containerID })
  }

  removeContainerByID(containerID) {
    return this.http.post<ResponseBody<any>>(Api.removeContainerByID, { "containerID": containerID })
  }

  removeContainer(containerID) {
    return this.http.post<ResponseBody<any>>(Api.removeContainer, { "containerID": containerID })
  }

  getMultiDropByContainers(containerID, isActive) {
    return this.http.post<ResponseBody<MultipleDelivery>>(Api.getMultiDropByContainers, { "containerID": containerID, "isActive": isActive })
  }

  saveDataImport(saveDataImport: any) {
    return this.http.post<ResponseBody<MultipleDelivery>>(Api.saveDataImport, saveDataImport);
  }

  getContainerFiler(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getContainerFiler, filter);
  }

  getExportContainer(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getExportContainer, filter);
  }

  onUpdateStatusContainer(container) {
    return this.http.post<ResponseBody<any>>(Api.onUpdateStatusContainer, container);
  }

  getBookingNotification(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getBookingNotification, filter);
  }

  getContainerByStatusFilter(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getContainerByStatusFilter, filter);
  }

  onAssignBizPartner(container: any) {
    return this.http.post<ResponseBody<any>>(Api.onAssignBizPartner, container);
  }

  onUpdateContainerBizPartner(container: ContainerModel) {
    return this.http.post<ResponseBody<any>>(Api.onUpdateContainerBizPartner, container);
  }

}
