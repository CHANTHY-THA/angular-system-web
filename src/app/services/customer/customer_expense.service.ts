import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { BaseService } from '../base.service';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { JWTHelper } from 'src/app/utilities/jwt';
import { CustomerExpenseModel } from 'src/app/model/customer_expense.model';

@Injectable({
  providedIn: 'root'
})
export class CustomerExpenseService extends BaseService {
  constructor(
    private http: HttpClient,
    router: Router,
    jwtService: JWTHelper
  ) { super(router, jwtService); }

  saveCustomerExpense(customer: CustomerExpenseModel) {
    return this.http.post<ResponseBody<any>>(Api.saveCustomerExpense, customer);
  }

  getAllExpenseCustomers() {
    return this.http.post<ResponseBody<any>>(Api.getAllExpenseCustomers, {});
  }

  getCustomerExpenseList(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getCustomerExpenseList, filter);
  }

  getCountCustomerExpense() {
    return this.http.post<ResponseBody<any>>(Api.getCountCustomerExpense, {});
  }

  getCustomerExpenseByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.getCustomerExpenseByID, { "ID": ID });
  }

  removeCustomerExpenseByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.removeCustomerExpenseByID, { "ID": ID });
  }

  getCustomerExpenseByName(criterial: any) {
    return this.http.post<ResponseBody<any>>(Api.getCustomerExpenseByName, { "criterial": criterial });
  }
}
