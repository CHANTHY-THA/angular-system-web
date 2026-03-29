import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Api } from '../../utilities/api';
import { EmailModel } from '../../model/email.model';
import { ResponseBody } from '../../utilities/responsebody';
import { JWTHelper } from 'src/app/utilities/jwt';

@Injectable({
  providedIn: 'root'
})
export class MailService extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  // return token , refresh token , expire of token
  sendMail(email: EmailModel) {
    return this.http.post<ResponseBody<any>>(Api.sendMail, email)
  }
}
