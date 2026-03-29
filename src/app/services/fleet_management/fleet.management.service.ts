import { Injectable } from "@angular/core";
import { BaseService } from "../base.service";
import { HttpClient } from "@angular/common/http";
import { Router } from "@angular/router";
import { JWTHelper } from "src/app/utilities/jwt";
import { ContainerCostModel } from "../../model/container_cost.model";
import { ResponseBody } from "../../utilities/responsebody";
import { Api } from "src/app/utilities/api";
import { ContainerModel } from "src/app/model/container.model";
import { CostServiceItemModel } from "src/app/model/cost_service_item.model";

@Injectable({
  providedIn: "root",
})
export class FleetManagementService extends BaseService {
  constructor(
    private readonly http: HttpClient,
    router: Router,
    jwtService: JWTHelper
  ) {
    super(router, jwtService);
  }

  // createdContainerCost(containerCostModel: ContainerCostModel) {
  //   return this.http.post<ResponseBody<any>>(
  //     Api.createdContainerCost,
  //     containerCostModel
  //   );
  // }

  // createdCostServiceItem(costServiceItemModel: CostServiceItemModel) {
  //   return this.http.post<ResponseBody<any>>(
  //     Api.createdCostServiceItem,
  //     costServiceItemModel
  //   );
  // }

  // createdContainerCostAll(containerList: ContainerCostModel[]) {
  //   return this.http.post<ResponseBody<any>>(
  //     Api.createdContainerCostAll,
  //     containerList
  //   );
  // }

  // getCostByContainerID(id: number) {
  //   return this.http.get<ResponseBody<any>>(`${Api.getCostByContainerID}/${id}`);
  // }
}
