import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { Api } from '../../utilities/api';
import { ResponseBody } from '../../utilities/responsebody';
import { JWTHelper } from 'src/app/utilities/jwt';
import { FleetOrderModel } from 'src/app/model/fleet_order.model';

@Injectable({
    providedIn: 'root'
})
export class TelegramService extends BaseService {

    constructor(
        private http: HttpClient,
        router: Router,
        jwtService: JWTHelper
    ) { super(router, jwtService); }

    sendFleetOrder(orders: any) {
        return this.http.post<ResponseBody<any>>(Api.sendFleetOrder, orders);
    }

    onSaveFleetOrder(fleetOrder: FleetOrderModel) {
        return this.http.post<ResponseBody<any>>(Api.onSaveFleetOrder, fleetOrder);
    }

    deleteTelegramMessage(filter: any) {
        return this.http.post<ResponseBody<any>>(Api.deleteTelegramMessage, filter);
    }
}