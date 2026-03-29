import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';
import { TemplateDialogComponent } from './template-dialog/template-dialog.component';

@Component({
  selector: 'app-template',
  templateUrl: './template.component.html',
  styleUrls: ['./template.component.css']
})
export class TemplateComponent implements OnInit {

  session: SessionManagement = new SessionManagement()
  permission: Permission
  constructor(
    public dialog: MatDialog,
    public router: Router,
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.expensetemplateID)[0]
    if (this.permission && this.permission.isView) {
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify)
    }
  }

  openPredataDialog() {
    const dialogRef = this.dialog.open(TemplateDialogComponent, { height: "650px", width: '1000px', })
    dialogRef.afterClosed().subscribe(result => {});
  }
}
