import { HttpClient } from "@angular/common/http";
import { BaseService } from "../base.service";
import { Router } from "@angular/router";
import { JWTHelper } from "src/app/utilities/jwt";
import { Injectable } from "@angular/core";
import { DutyTaxModel } from "src/app/model/duty_tax.model";
import { ResponseBody } from "../../utilities/responsebody";
import { Api } from "../../utilities/api";
import { CriterialFilter } from "src/app/model/filter/criterialFilter";

@Injectable({
    providedIn: 'root'
})

export class DutyTaxService extends BaseService {

    constructor(
        private http: HttpClient,
        router: Router,
        jwtService: JWTHelper
    ) { super(router, jwtService); }

    saveDutyTaxRequest(dutyTax: DutyTaxModel) {
        return this.http.post<ResponseBody<any>>(Api.saveDutyTaxRequest, dutyTax);
    }

    getDutyTaxRequestList(filter: CriterialFilter) {
        return this.http.post<ResponseBody<any>>(Api.getDutyTaxRequestList, filter);
    }

    getCountDutyTaxRequest(filter: any) {
        return this.http.post<ResponseBody<any>>(Api.getCountDutyTaxRequest, filter);
    }

    getDutyTaxByID(id: number) {
        return this.http.get<ResponseBody<any>>(`${Api.getDutyTaxByID}/${id}`);
    }

    getDutyTaxByBookingID(id: number) {
        return this.http.get<ResponseBody<any>>(`${Api.getDutyTaxByBookingID}/${id}`);
    }

    removeDutyTaxByID(id: number) {
        return this.http.delete<ResponseBody<any>>(`${Api.removeDutyTaxByID}/${id}`);
    }

    getDutyTaxRequestByFile(filter: any) {
        return this.http.post<ResponseBody<any>>(Api.getDutyTaxRequestByFile, filter);
    }

    getCountDutyTaxRequestByFilter(filter: any) {
        return this.http.post<ResponseBody<any>>(Api.getCountDutyTaxRequestByFilter, filter);
    }

    getDutyTaxRequestByFilter(filter: any) {
        return this.http.post<ResponseBody<any>>(Api.getDutyTaxRequestByFilter, filter);
    }

    updateDutyTaxRequest(filter: any) {
        return this.http.post<ResponseBody<any>>(Api.updateDutyTaxRequest, filter);
    }

    //get duty tax report
    getSummaryDutyTaxReport(filter: any) {
        return this.http.post<ResponseBody<any>>(Api.getSummaryDutyTaxReport, filter);
    }

    getDutyTaxReport(filter: any) {
        return this.http.post<ResponseBody<any>>(Api.getDutyTaxReport, filter);
    }
}