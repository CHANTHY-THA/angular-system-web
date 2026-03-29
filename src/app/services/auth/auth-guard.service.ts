import { Injectable } from "@angular/core";
import { ActivatedRouteSnapshot, CanActivate, RouterStateSnapshot } from "@angular/router";
import { JWTHelper } from "src/app/utilities/jwt";
import { SessionManagement } from "src/app/utilities/session_management";
import { BaseService } from "../base.service";

@Injectable({
    providedIn: 'root'
})
export class AuthGuardService implements CanActivate {
    constructor(
        private session: SessionManagement,
        private jwtService: JWTHelper,
        private baseService: BaseService
    ) { }

    canActivate(rout: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
        if (this.jwtService.isTokenExpired(this.session.getAcToken()!) == false) {
            return true;
        }

        // if can not activate will logout
        this.baseService.logout();

        return false;
    }

}