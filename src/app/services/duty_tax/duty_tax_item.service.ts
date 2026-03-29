import { HttpClient } from "@angular/common/http";
import { BaseService } from "../base.service";
import { Router } from "@angular/router";
import { JWTHelper } from "src/app/utilities/jwt";
import { Injectable } from "@angular/core";
import { ResponseBody } from "../../utilities/responsebody";
import { Api } from "../../utilities/api";
import { DutyTaxItemModel } from "src/app/model/duty_tax_item.model";
import { CriterialFilter } from "src/app/model/filter/criterialFilter";

@Injectable({
    providedIn: 'root'
})

export class DutyTaxItemService extends BaseService {

    constructor(
        private http: HttpClient,
        router: Router,
        jwtService: JWTHelper
    ) { super(router, jwtService); }

    saveDutyTaxService(service: DutyTaxItemModel) {
        return this.http.post<ResponseBody<any>>(Api.saveDutyTaxService, service);
    }

    getDutyTaxServiceByID(id: number) {
        return this.http.get<ResponseBody<any>>(`${Api.getDutyTaxServiceByID}/${id}`);
    }

    getDutyTaxServiceByName(name: string) {
        return this.http.get<ResponseBody<any>>(`${Api.getDutyTaxServiceByName}/${name}`);
    }

    getListDutyTaxItem(filter: CriterialFilter) {
        return this.http.post<ResponseBody<any>>(Api.getListDutyTaxItem, filter);
    }

    getCountDutyTaxService(filter: CriterialFilter) {
        return this.http.post<ResponseBody<any>>(Api.getCountDutyTaxService, filter);
    }

    getAllDutyTaxItem() {
        return this.http.post<ResponseBody<any>>(Api.getAllDutyTaxItem, {});
    }

    removeDutyTaxServiceByID(filter: any) {
        return this.http.post<ResponseBody<any>>(Api.removeDutyTaxServiceByID, filter);
    }

}