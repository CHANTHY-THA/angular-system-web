import { Component, OnInit, EventEmitter, ViewChild } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatTableDataSource } from '@angular/material/table';
import { MatTable } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GroupService } from '../../../services/group/group.service';
import { GroupModel } from '../../../model/group.model';
import { DepartmentModel } from '../../../model/department.model';
import { StatusCode } from '../../../utilities/StatusCode';
import { DepartmentService } from '../../../services/department/department.service';
import { Permission } from '../../../model/permission.model';
import { Criterial } from '../../../services/predata/criterial';
import { ActivatedRoute, Router } from '@angular/router';
import { ComponentUtilities } from '../../../utilities/componentUtilities';
import { UserModel } from '../../../model/user.model';
import { BaseComponent } from '../../baseComponent';
import { GroupBorderModel } from 'src/app/model/group-border.model';
import { GroupBorderService } from 'src/app/services/group/group-border.service';
import { ENTER, COMMA } from '@angular/cdk/keycodes';
import { GroupDepartmentModel } from 'src/app/model/group-department.model';
import swal from 'sweetalert2';

@Component({
  selector: 'app-group-form',
  templateUrl: './group-form.component.html',
  styleUrls: ['./group-form.component.scss']
})
export class GroupFormComponent extends BaseComponent implements OnInit {
  displayedColumns: string[] = ['Page', 'View', 'Add', 'Edit', 'Remove', 'Department', 'ViewAll', 'Draft', 'Submit', 'Verify', 'Approve', 'Complete'];
  public dataSourcePermission: MatTableDataSource<Permission> = new MatTableDataSource();
  @ViewChild('tblPagePermission', { static: false }) tblPagePermission: MatTable<any>;

  groupController = new FormControl();
  onAddGroup = new EventEmitter();
  departmentList: DepartmentModel[];
  availableDepartments: DepartmentModel[] = [];
  borderList: GroupBorderModel[];
  group: GroupModel = new GroupModel();
  isEdit = "0";
  isLoading: boolean = true;
  separatorKeysCodes = [ENTER, COMMA];
  groupDepartmentControl = new FormControl([]);
  groupDepartmentInputControl = new FormControl();

  pageForm = new FormGroup(
    {
      ID: new FormControl(),
      titleEN: new FormControl,
      titleKH: new FormControl,
      pageUrl: new FormControl,
      code: new FormControl,
      description: new FormControl,
      isActive: new FormControl,
      created: new FormControl
    }
  )

  constructor(
    private readonly activateRoute: ActivatedRoute,
    private readonly groupService: GroupService,
    private readonly departmentService: DepartmentService,
    private readonly matSnackbar: MatSnackBar,
    public route: Router,
    private readonly groupBorderService: GroupBorderService
  ) {
    super(route)
  }

  async ngOnInit() {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.groupFormPageID);
    if (this.permission && this.permission.isView) {
      await this.loadGroupPermission();
      this.onLoadPreData();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  async loadGroupPermission(): Promise<void> {
    this.isLoading = true;

    try {
      const id = Number(this.activateRoute.snapshot.paramMap.get('id'));
      if (!id) {
        await this.getPageList();
        this.isLoading = false;
        return;
      }

      const res = await this.groupService
        .getPermissionByGroupID(id)
        .toPromise();

      if (res.status === StatusCode.success && res.body?.length > 0) {
        this.group = res.body[0] as GroupModel;
        this.dataSourcePermission.data = this.group.groupPermission;

        await this.getPageList();
      }

      this.tblPagePermission?.renderRows();

    } catch (error) {
      console.error(error);
    } finally {
      this.isLoading = false;
    }
  }

  onClick_Save() {
    this.group.groupPermission = this.dataSourcePermission.data;
    this.group.modifyBy = this.user.lastName + ' ' + this.user.firstName;
    this.group.modifyDate = new Date();

    swal({
      title: "Are you sure to save?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.isLoading = true;
        this.groupService.addGroup(this.group).subscribe(res => {
          this.isLoading = false;
          if (res.status == StatusCode.success) {
            this.matSnackbar.open(res.status, res.status, {
              duration: 3000,
            });
            this.onAddGroup.emit(res);
            this.route.navigate(["/groups"])
          } else {
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 3000,
            });
          }
        })
      }
    }).catch(swal.noop);
  }

  onLoadPreData() {
    this.departmentService.getAllListDepartments().subscribe(res => {
      if (res.status == StatusCode.success && res.status.length > 0) {
        this.departmentList = res.body;
        this.availableDepartments = res.body;
      }
    })

    this.groupBorderService.getListGroupBorder().subscribe(res => {
      if (res.status == StatusCode.success && res.status.length > 0) {
        this.borderList = res.body;
      }
    })
  }

  async getPageList(): Promise<void> {
    try {
      const res = await this.groupService.getAllPages().toPromise();

      if (res.status !== StatusCode.success || !res.body?.length) {
        this.tblPagePermission?.renderRows();
        return;
      }

      const existingPageIds = new Set(
        this.dataSourcePermission.data.map(p => p.pageID)
      );

      const newPermissions: Permission[] = res.body
        .filter(page => !existingPageIds.has(page.ID))
        .map(page => {
          const permission = new Permission();
          permission.pageID = page.ID;
          permission.page = page;
          return permission;
        });

      // Always update dataSource and render
      this.dataSourcePermission.data = [
        ...this.dataSourcePermission.data,
        ...newPermissions
      ];

      this.tblPagePermission?.renderRows();

    } catch (err) {
      console.error('Failed to load pages', err);
      this.tblPagePermission?.renderRows();
    }
  }

  change(event) {
    this.group.isDisabled = event.checked;
  }

  // AddnewPage() {
  //   let page: any;
  //   page = this.pageForm.getRawValue() as PageModel
  //   // console.log(page);

  //   this.groupService.savePage(page)
  //   .subscribe(res => {

  // console.log(res.body)
  // if (res.status == StatusCode.success && res.body.length > 0) {
  //   res.body.forEach(ele => {
  //     let p = new Permission()
  //     p.pageID = ele.ID
  //     p.page = ele
  //     let filter = this.dataSourcePermission.data.filter(res => res.pageID == p.pageID)
  //     if (filter.length == 0) {
  //       this.dataSourcePermission.data.push(p)
  //     }
  //   })
  //   this.tblPagePermission.renderRows();
  // }
  //   })
  // }

  // onDepartmentSelectChanged() {}

  get filteredDepartmentList(): DepartmentModel[] {
    const input = this.groupDepartmentInputControl.value?.toLowerCase() || '';
    return this.availableDepartments
      .filter(department => !this.group.groupDepartment.find(gd => gd.departmentID == department.ID))
      .filter(department => department.name.toLowerCase().includes(input));
  }

  selectDepartment(department: DepartmentModel) {
    if (!this.group.groupDepartment.find(d => d.departmentID == department.ID)) {
      const gd = new GroupDepartmentModel();
      gd.departmentID = department.ID;
      gd.department = department;
      gd.isActive = true;
      this.group.groupDepartment.push(gd);
    }
    this.groupDepartmentInputControl.setValue('');
  }

  removeDepartment(gd: GroupDepartmentModel) {
    this.group.groupDepartment = this.group.groupDepartment.filter(d => d.departmentID !== gd.departmentID);
  }

}
