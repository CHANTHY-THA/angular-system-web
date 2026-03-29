import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';

@Injectable({
  providedIn: 'root'
})
export class ExpenseRequestService extends BaseService {

  constructor(private http: HttpClient, router: Router,jwtService: JWTHelper) { super(router,jwtService); }

  saveExpense(expense: any) {
    return this.http.post<ResponseBody<any>>(Api.saveExpense, expense)
  }

  removeExpenseServiceoperation(ID : number) {
    return this.http.post<ResponseBody<any>>(Api.removeExpenseServiceoperation, {ID:ID})
  }
}
