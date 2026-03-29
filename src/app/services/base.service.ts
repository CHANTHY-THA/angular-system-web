import { HttpClient, HttpHeaders } from '@angular/common/http';
import { JWTHelper } from '../utilities/jwt';
import { SessionManagement } from '../utilities/session_management';
import { Router } from '@angular/router';
import { Injectable } from '@angular/core';

@Injectable({
    providedIn: 'root'
  })
export class BaseService {

    constructor(protected router: Router,protected jwtService: JWTHelper) { 
        if(!this.isValidToken()){
           this.logout();
        }
    }


 public logout() {
    localStorage.clear();
    this.router.navigate(['pages/login']);
  }

    getHeader() {
        let headers = new HttpHeaders({
            'Content-Type': 'application/json',
            "client_id": "CK9999",
            "key": "99596168-f64f-489a-8679-c02eaf7b3d49"
        });
        return headers;
    }

    isValidToken() {
        try {
            let session = new SessionManagement()
            // let decode = new JWTHelper(session.getAcToken()).decode()

            // set token to jwt
            this.jwtService.setAcToken(session.getAcToken())
            // get token from jwt
            let token = this.jwtService.decode();

            var currentTimeStamp = Date.parse(new Date().toLocaleString()) / 1000;
            // if current date  > token date
            if (currentTimeStamp >= token.exp) {
                return false;
            }
            else {
                return true;
            }
        } catch (error) {
            return false;
        }
    }

}

export enum ResponseCode {
    invalid_grant = 403,
    unathorize = 401
}