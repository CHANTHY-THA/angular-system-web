import { Injectable } from '@angular/core';
import { BaseService } from '../base.service';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { SessionManagement } from 'src/app/utilities/session_management';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { JWTHelper } from 'src/app/utilities/jwt';
import { ExpenseOperationModulRequest } from 'src/app/model/expenst_operation.model';

@Injectable({
  providedIn: 'root'
})
export class ExpenseRequest extends BaseService {

  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  saveExpenseOperation(expenseops: any) {
    return this.http.post<ResponseBody<any>>(Api.saveExpenseOperation, expenseops)
  }

  removeExpense(expenseID) {
    let session = new SessionManagement()
    return this.http.post<ResponseBody<any>>(Api.removeExpense, { expenseID: expenseID, userID: session.getUID() })
  }

  getListExpenseOperations(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getListExpenseOperations, filter)
  }

  getExistingExpenseBycksnfile(cksnfile) {
    return this.http.post<ResponseBody<any>>(Api.getExistingExpenseBycksnfile, { cksnfile: cksnfile })
  }


  getExpenseByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.getExpenseByID, { "ID": ID })
  }


  getExpenseRequestByCKSNNo(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getExpenseRequestByCKSNNo, filter)
  }

  getListExpenseByFilter(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getListExpenseByFilter, filter);
  }

  getEnterBatchReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getEnterBatchReport, filter);
  }

  getExpenseSummaryReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getExpenseSummaryReport, filter);
  }

  getExpenseReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getExpenseReport, filter);
  }

  getCustomerJobReport(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getCustomerJobReport, filter);
  }

  updateckoperationByID(ckoperation: any) {
    return this.http.post<ResponseBody<any>>(Api.updateckoperationByID, ckoperation);
  }

  updateExpenseStatus(expenseRequest: ExpenseOperationModulRequest) {
    return this.http.put<ResponseBody<any>>(Api.updateExpenseStatus, expenseRequest);
  }

  updateNumOfexist(expense: any) {
    return this.http.post<ResponseBody<any>>(Api.updateNumOfexist, expense);
  }

  getExpenseNotification(filter: any) {
    return this.http.post<ResponseBody<any>>(Api.getExpenseNotification, filter);
  }

  getAllExpenseCustomers() {
    return this.http.post<ResponseBody<any>>(Api.getAllExpenseCustomers, {});
  }

  approveExpense(expense: any) {
    return this.http.post<ResponseBody<any>>(Api.approveExpense, expense);
  }

  saveDataImportExpense(data: any) {
    return this.http.post<ResponseBody<any>>(Api.saveDataImportExpense, data);
  }

  getBillingExpenseRequestByCKSNFile(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getBillingExpenseRequestByCKSNFile, filter);
  }
}
