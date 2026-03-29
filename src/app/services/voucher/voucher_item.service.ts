import { filter } from 'rxjs/operators';
import { Injectable } from '@angular/core';
import { UserModel } from '../../model/user.model';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { HttpClient } from '@angular/common/http';
import { BaseService } from '../base.service';
import { SessionManagement } from '../../utilities/session_management';
import { Router } from '@angular/router';
import { JWTHelper } from '../../utilities/jwt';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { VoucherItemModel } from 'src/app/model/voucher_item.model';

@Injectable({
  providedIn: 'root'
})
export class VoucherItemService extends BaseService {

  constructor(
    private http: HttpClient,
    router: Router,
    jwtService: JWTHelper,
  ) { super(router, jwtService); }

  createServiceItem(voucherItem: VoucherItemModel) {
    return this.http.post<ResponseBody<any>>(Api.createServiceItem, voucherItem)
  }

  updateServiceItem(voucherItem: VoucherItemModel) {
    return this.http.put<ResponseBody<any>>(`${Api.updateServiceItem}/${voucherItem.ID}`, voucherItem);
  }

  searchServiceItemByName(name: string) {
    return this.http.post<ResponseBody<any>>(Api.searchServiceItemByName, name)
  }

  deleteServiceItemByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.deleteServiceItemByID, { ID })
  }

  getServiceItemList() {
    return this.http.get<ResponseBody<any>>(Api.getServiceItemList)
  }

  getServiceItemByID(ID: number) {
    return this.http.get<ResponseBody<any>>(`${Api.getServiceItemByID}/${ID}`);
  }


}
