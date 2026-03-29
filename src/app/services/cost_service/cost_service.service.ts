import { Injectable } from "@angular/core";
import { BaseService } from "../base.service";
import { HttpClient } from "@angular/common/http";
import { Router } from "@angular/router";
import { JWTHelper } from "src/app/utilities/jwt";
import { ResponseBody } from "../../utilities/responsebody";
import { Api } from "src/app/utilities/api";
import { CostServiceItemModel } from "src/app/model/cost_service_item.model";
import { CriterialFilter } from "src/app/model/filter/criterialFilter";


@Injectable({
  providedIn: "root",
})
export class CostServiceItem extends BaseService {
  constructor(
    private readonly http: HttpClient,
    router: Router,
    jwtService: JWTHelper
  ) {
    super(router, jwtService);
  }

  createdCostServiceItem(costServiceItemModel: CostServiceItemModel) {
    return this.http.post<ResponseBody<any>>(
      Api.createdCostServiceItem,
      costServiceItemModel
    );
  }

  deleteCostServiceItemByID(ID: number) {
    return this.http.post<ResponseBody<any>>(
      Api.deleteCostServiceItemByID, { ID: ID }
    );
  }

  getCostServiceItemByID(ID: number) {
    return this.http.get<ResponseBody<any>>(
      `${Api.getCostServiceItemByID}/${ID}`
    );
  }

  getListOfCostServiceItem() {
    return this.http.post<ResponseBody<any>>(Api.getListOfCostServiceItem, {});
  }

  filterCostServiceItemByDate(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.filterCostServiceItemByDate, filter)
  }
}