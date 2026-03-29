import { Component, OnInit, ViewChild } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { MatSnackBar } from "@angular/material/snack-bar";
import { MatTable, MatTableDataSource } from "@angular/material/table";
import { Router } from "@angular/router";
import { ExpenseTemplateModel } from "src/app/model/expensetemplate.model";
import { CriterialFilter } from "src/app/model/filter/criterialFilter";
import { Permission } from "src/app/model/permission.model";
import { UserModel } from "src/app/model/user.model";
import { ExpenseTemplateService } from "src/app/services/expense_template/expense_template";
import { OfficeService } from "src/app/services/offices/office.service";
import { Criterial } from "src/app/services/predata/criterial";
import { DateFormatPipe } from "src/app/utilities/DateFormatPipe";
import { StatusCode } from "src/app/utilities/StatusCode";
import { ComponentUtilities } from "src/app/utilities/componentUtilities";
import { SessionManagement } from "src/app/utilities/session_management";
import { OfficeModel } from "src/app/model/office.model";
import { ExpenseOperationTemplateModel } from "src/app/model/expense_template.model";
import { PrintPageComponentService } from "src/app/cksn/print-page-component/print-page-component";
import * as XLSX from 'xlsx';
import swal from "sweetalert2";
import { MatSort } from "@angular/material/sort";
import { Subject } from "rxjs";
import { debounceTime, distinctUntilChanged } from "rxjs/operators";

@Component({
  selector: "app-template-component",
  templateUrl: "./template-component.component.html",
  styleUrls: ["./template-component.component.scss"],
})
export class TemplateComponentComponent implements OnInit {
  displayedColumns: string[] = [
    "#",
    "title",
    "createdDate",
    "modify_date",
    "action",
  ];
  preExpenseList: ExpenseTemplateModel[] = [];
  public dataSourceExpenseTemplate: MatTableDataSource<ExpenseTemplateModel> = new MatTableDataSource();
  @ViewChild("tblExpenseTemplate", { static: false }) tblExpenseTemplate: MatTable<any>;
  @ViewChild(MatSort, { static: false }) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  groupID: number;
  officeID: number;
  criterial: string = "";
  filter: CriterialFilter;
  officeList: OfficeModel[] = [];
  selectedOffice = [];
  myoffice: any;
  exptemList: ExpenseOperationTemplateModel[];
  extem = [];
  mytemplate: any;
  inviableLoading = false;
  isFocused: boolean = false;
  search$ = new Subject<string>();

  constructor(
    private expenseTemService: ExpenseTemplateService,
    private officeService: OfficeService,
    private datePip: DateFormatPipe,
    public dialog: MatDialog,
    private matSnackbar: MatSnackBar,
    public router: Router,
    private printExpenseService: PrintPageComponentService
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.groupID = user.group.ID;
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.expensetemplateID)[0];

    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.getOfficeList();
      this.getExpTemList();
      this.initializeGlobalSearch();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourceExpenseTemplate.sort = this.sort;
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.operationID = parseInt(this.session.getUID());
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.filter.isViewAll = this.permission.isViewAll;
    this.getListExpenseTemplate(this.filter);
    this.setUpPagination();
  }

  setUpPagination() {
    this.expenseTemService.getCountExpenseTemplate(this.filter).subscribe((res) => {
      if (res.status == StatusCode.success) {
        this.pageLength = res.body[0];
      }
    });
  }

  paginatorEvent(event) {
    let pageIndex = event.pageIndex * event.pageSize;
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getListExpenseTemplate(this.filter);
  }

  getListExpenseTemplate(filter: CriterialFilter) {
    this.inviableLoading = true;
    this.expenseTemService.getListExpenseTemplate(filter).subscribe((res) => {
      this.inviableLoading = false;
      this.dataSourceExpenseTemplate.data = [];
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceExpenseTemplate.data = res.body;
      }
    });
  }

  onClickEdit(id: number) {
    this.router.navigate(["./template-form", id]);
  }

  removeTemplate(element: ExpenseTemplateModel) {
    swal({
      title: "Are you sure to delete?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.expenseTemService.removeTemplate(element.ID).subscribe((res) => {
          if (res.status == StatusCode.success) {
            this.dataSourceExpenseTemplate.data.splice(this.dataSourceExpenseTemplate.data.indexOf(element), 1);
            this.dataSourceExpenseTemplate.sort = this.sort;
            this.tblExpenseTemplate.renderRows();
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 3000,
            });

          } else {
            console.log(res.body);
            this.matSnackbar.open(res.body[0].toString(), "Close");
          }
        });
      }
    });
  }

  onClick_Search(temName: string) {
    this.inviableLoading = true;
    this.expenseTemService.onSearchTemplateByName(temName).subscribe(res => {
      this.inviableLoading = false;
      this.dataSourceExpenseTemplate.data = [];
      this.pageLength = res.body.length;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceExpenseTemplate.data = res.body;
      }
    });
  }

  initializeGlobalSearch() {
    this.search$
      .pipe(
        debounceTime(400),
        distinctUntilChanged()
      )
      .subscribe(value => {
        this.onClick_Search(value);
      });
  }

  applyFilter(event: any) {
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceExpenseTemplate.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceExpenseTemplate.data = [];
    this.dataSourceExpenseTemplate.filter = value;
    this.initFilter();
  }

  onSelectTemplate(ID: number) {
    this.mytemplate = ID;
    this.expenseTemService.getExpenseTemplateByID(ID).subscribe((res) => {
      this.selectedOffice = [];
      this.myoffice = [];
      this.extem = [];
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.extem = res.body;
        res.body.forEach((of) => {
          let ex = this.officeList.filter((tem) => tem.ID == of.officeID);
          this.selectedOffice.push(ex[0]);
        });
        this.myoffice = this.selectedOffice;
      }
    });
  }

  getExpTemList() {
    this.expenseTemService.getExpTemList().subscribe((res) => {
      if (res.body.length > 0 && res.status == StatusCode.success) {
        this.exptemList = res.body;
      }
    });
  }

  // get all office
  getOfficeList() {
    this.officeService.getAllOffices().subscribe((res) => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.officeList = res.body;
      }
    });
  }

  shareTemplate() {
    if (this.myoffice != undefined) {
      this.myoffice.forEach((office) => {
        let isExistingData = this.exptemList.filter(
          (exptemp) =>
            exptemp.officeID == office.ID &&
            exptemp.exptempID == this.mytemplate
        );
        let extem = this.extem.filter((ex) => ex.officeID == office.ID);
        this.extem.splice(this.extem.indexOf(extem[0]), 1);
        let isActive = 0;
        isActive =
          isExistingData.length > 0 ? isExistingData[0].isActive : undefined;
        if (isActive == 0 || isExistingData.length == 0) {
          let exTem = new ExpenseOperationTemplateModel();
          isExistingData.length > 0
            ? (exTem.ID = isExistingData[0].ID)
            : undefined;
          exTem.exptempID = this.mytemplate;
          exTem.officeID = office.ID;
          exTem.isActive = 1;

          this.expenseTemService.saveExpenseTemplate(exTem).subscribe((res) => {
            if (res.status == StatusCode.success && res.body.length > 0) {
              this.matSnackbar.open(res.body[0].toString(), res.status, {
                duration: 2000,
              });
              this.mytemplate = null;
            }
          });
        }
      });

      // Unshare template replace isActive to 0
      this.extem.length > 0 ? this.unshareTemplate() : undefined;
    }
  }

  unshareTemplate() {
    this.extem.forEach((ex) => {
      this.expenseTemService.removeExpenseTemplate(ex.ID).subscribe((res) => {
        if (res.status == StatusCode.success) {
          this.matSnackbar.open(res.body[0], "success", {
            duration: 3000,
          });
          this.mytemplate = null;
        }
      });
    });
  }

  onClickMyTemplate(id: number) {
    this.router.navigate(["./expense-form", id], { queryParams: { template: true } });
  }

  onClick_print(expTemp) {
    this.expenseTemService.getTemplateByID(expTemp.ID).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.printExpenseService.onPrintExTemplate(res.body[0]);
      }
    })
  }

  // export expense template
  getExportExpenseTemplate() {
    this.expenseTemService.getExportExpenseTemplate().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(tem => {
          tem.TYPE = tem.TYPE == 2 ? "Container" : "Document";
        })

        const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(res.body);
        /* generate workbook and add the worksheet */
        const wb: XLSX.WorkBook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
        /* save to file */
        let reportName = "Expense Template List"
        let fileName = reportName + " " + this.datePip.formatdate(new Date(), "dd-MMM-yyyy")
        XLSX.writeFile(wb, fileName + '.xlsx');
      }
    })
  }

}
