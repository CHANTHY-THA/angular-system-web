import { Component, OnInit, ViewChild } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { ExpenseTemplateModel } from 'src/app/model/expensetemplate.model';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { ExpenseTemplateService } from 'src/app/services/expense_template/expense_template';
import { Criterial } from 'src/app/services/predata/criterial';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';

@Component({
  selector: 'app-template-dialog',
  templateUrl: './template-dialog.component.html',
  styleUrls: ['./template-dialog.component.css']
})
export class TemplateDialogComponent implements OnInit {
  displayedColumns: String[] = ["No", "Title", "CreatedDate", "Action"]
  public dataSourceTemplate: MatTableDataSource<ExpenseTemplateModel> = new MatTableDataSource()
  @ViewChild('tblExpenseTemplate', { static: false }) tblPredata: MatTable<any>

  session: SessionManagement = new SessionManagement()
  permission: Permission

  constructor(
    public dialogRef: MatDialogRef<TemplateDialogComponent>,
    private expenseTemService: ExpenseTemplateService,
    private datePip: DateFormatPipe,
    public router: Router
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.expensetemplateID)[0]
    if (this.permission && this.permission.isView == true) {
      this.getShareExpenseTemplate();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify)
    }
  }

  getShareExpenseTemplate() {
    let user = this.session.getLoginSession() as UserModel
    let json = {
      officeID: user.office.ID,
      isViewAll: this.permission.isViewAll
    }

    this.expenseTemService.getShareExpenseTemplate(json).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(tem => {
          if (tem.createdDate != null) {
            tem.createdDate = this.datePip.formatdate(tem.createdDate, "dd-MMM-yyyy hh:mm aa")
          }
        })

        this.dataSourceTemplate.data = res.body;
      }
    })
  }

  onUseTemplate(id: number) {
     this.router.navigate(["./expense-form", id], { queryParams: { template: true } });
    this.onClick_No();
  }

  onClick_No() {
    this.dialogRef.close();
  }

}
