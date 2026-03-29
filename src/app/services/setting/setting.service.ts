import { Injectable } from "@angular/core";
import { BaseService } from "../base.service";
import { JWTHelper } from "src/app/utilities/jwt";
import { Router } from "@angular/router";
import { HttpClient } from "@angular/common/http";
import { ResponseBody } from "src/app/utilities/responsebody";
import { Api } from "src/app/utilities/api";
import { SettingModel } from "src/app/model/setting.model";

@Injectable({
    providedIn: 'root'
})

export class SettingService extends BaseService {
    constructor(private readonly http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

    saveSetting(setting: SettingModel) {
        return this.http.post<ResponseBody<any>>(Api.saveSetting, setting);
    }

    getSettingByPage(filter: { pageID: number; userID: number; }) {
        return this.http.post<ResponseBody<any>>(Api.getSettingByPage, filter);
    }

    getSettingByUser(ID: number) {
        return this.http.post<ResponseBody<any>>(Api.getSettingByUser, { "ID": ID });
    }
}