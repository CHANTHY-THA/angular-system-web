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
export class ExpenseTemplateService extends BaseService {
  constructor(private http: HttpClient, router: Router, jwtService: JWTHelper) { super(router, jwtService); }

  // ====================Save Expense template==================
  saveTemplate(template: any) {
    return this.http.post<ResponseBody<any>>(Api.saveTemplate, template)
  }

  getListExpenseTemplate(filter) {
    return this.http.post<ResponseBody<any>>(Api.getListExpenseTemplate, filter)
  }

  getCountExpenseTemplate(filter) {
    return this.http.post<ResponseBody<any>>(Api.getCountExpenseTemplate, filter)
  }

  removeTemplate(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.removeTemplate, { ID: ID })
  }

  // ====================Share Expense template==================
  saveExpenseTemplate(expenseTemplate: any) {
    return this.http.post<ResponseBody<any>>(Api.saveExpenseTemplate, expenseTemplate)
  }

  getExpTemList() {
    return this.http.post<ResponseBody<any>>(Api.getExpTemList, {})
  }

  getShareExpenseTemplate(filter) {
    return this.http.post<ResponseBody<any>>(Api.getShareExpenseTemplate, filter)
  }

  removeExpenseTemplate(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.removeExpenseTemplate, { ID: ID })
  }

  getExpenseTemplateByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.getExpenseTemplateByID, { ID: ID })
  }

  getTemplateByID(ID: number) {
    return this.http.post<ResponseBody<any>>(Api.getTemplateByID, { ID: ID })
  }

  onSearchTemplateByName(name) {
    return this.http.post<ResponseBody<any>>(Api.onSearchTemplateByName, { name: name })
  }

  getExportExpenseTemplate() {
    return this.http.post<ResponseBody<any>>(Api.getExportExpenseTemplate, {})
  }

}
