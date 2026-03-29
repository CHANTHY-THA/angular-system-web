import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { Router } from '@angular/router';
import { JWTHelper } from 'src/app/utilities/jwt';
import { FleetViewModel } from 'src/app/model/fleet_view.model';

@Injectable({
  providedIn: 'root'
})
export class FleetViewService extends BaseService {

  constructor(
    private readonly http: HttpClient,
    router: Router,
    jwtService: JWTHelper
  ) { super(router, jwtService); }

  addFleetView(fleetView: FleetViewModel) {
    return this.http.post<ResponseBody<any>>(Api.addFleetView, fleetView);
  }

  getFleetViewByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.getFleetViewByID, { "ID": ID });
  }

}
