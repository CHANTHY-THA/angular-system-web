import { Component, OnInit } from '@angular/core';
import * as Chartist from 'chartist';
import { DashboardService } from '../services/dashbaord/dashboard.service';
import { StatusCode } from '../utilities/StatusCode';
import { Criterial } from '../services/predata/criterial';
import { UserModel } from '../model/user.model';
import { ComponentUtilities } from '../utilities/componentUtilities';
import { BaseComponent } from '../cksn/baseComponent';
import { Router } from '@angular/router';
import { FormControl, FormGroup } from '@angular/forms';
import { CriterialFilter } from '../model/filter/criterialFilter';
import { DateFormatPipe } from '../utilities/DateFormatPipe';

declare const $: any;

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent extends BaseComponent implements OnInit {
  bookingNumber: any;
  containerNumber: any;
  deliveredNumber: any;
  expenseNumber: any;
  inviableLoading = true;
  user: UserModel;
  filter = new CriterialFilter();

  statusNew = Criterial.booking_status_new;
  statusPending = Criterial.booking_status_pending;
  statusReject = Criterial.booking_status_reject;
  statusDone = Criterial.booking_status_done;

  billingStatusDraft = Criterial.billing_status_draft;
  billingStatusReject = Criterial.billing_status_reject;
  billingStatusSubmit = Criterial.billing_status_submitted;
  billingStatusApprove = Criterial.billing_status_approved;
  billingStatusComplete = Criterial.billing_status_completed;

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl()
  });

  tableData3: any;
  tableBilling: any;
  tableBillingKPI: any;

  constructor(
    private service: DashboardService,
    public router: Router,
    private datePip: DateFormatPipe
  ) {
    super(router)
  }

  ngOnInit() {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.dashboardID)[0];
    this.inviableLoading = false;

    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.getCountMonthlyBooking();
      this.getCountBookingStatusInMonth();
      this.getCountDataInMonth();
      this.getCountBillingStatusInMonth();
      this.getCountBillingKPI();
      this.inviableLoading = true;
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initFilter() {
    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 90); // get the last 3 month
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
    let toDate = new Date();
    toDate.setDate(toDate.getDate()); // today
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
    this.filterForm.get("fromDate").setValue(fromDate);
    this.filterForm.get("toDate").setValue(toDate.toISOString());
    this.filter.departmentID = this.user.group.departmentID;
    this.filter.isDepartment = this.permission.isDepartment ? 1 : 0;
    this.filter.isViewAll = this.permission.isViewAll;
    this.filter.operationID = this.permission.isViewAll ? Criterial.allValue : this.user.ID;
    this.filter.departmentList = this.user.group.groupDepartment.length > 0 ? this.user.group.groupDepartment?.map(gd => gd.departmentID) : [this.user.group.departmentID];
  }

  // click date change
  onDateChange() {
    this.filter.fromDate = this.datePip.formatdate(this.filterForm.value.fromDate, "yyyy-MM-dd");
    this.filter.toDate = this.datePip.formatdate(this.filterForm.value.toDate, "yyyy-MM-dd");
  }

  // count monthly booking
  getCountMonthlyBooking() {
    this.service.getCountMonthlyBooking(this.filter).subscribe(res => {
      if (res.status == StatusCode.success) {
        let arrayItem = [];
        res.body.forEach(ele => {
          arrayItem.push(Number(ele.Number));
        });

        new Chartist.Bar('#simpleBarChart',
          {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
            series: [arrayItem],
          },
          {
            high: 1500,
          }
        );
      }
    })
  }

  getCountBookingStatusInMonth() {
    this.service.getCountBookingStatusInMonth(this.filter).subscribe(res => {
      if (res.status == StatusCode.success) {
        let array = [];
        let No: number = 0;
        res.body.forEach(ele => {
          No = No + 1;
          ele.Number = Number(ele.Number).toLocaleString('en-US');
          let itemArrayList = [No, ele.Status, ele.Number];
          array.push(itemArrayList);
        });
        this.tableData3 = {
          headerRow: ['No', 'Status', 'Number'],
          dataRows: array
        };
      }
    })
  }

  // get count billing status by month
  getCountBillingStatusInMonth() {
    this.service.getCountBillingStatusInMonth(this.filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        let array = [];
        let No: number = 0;
        res.body.forEach(ele => {
          No = No + 1;
          ele.Number = Number(ele.Number).toLocaleString('en-US');
          let itemArrayList = [No, ele.Status, ele.Number];
          array.push(itemArrayList);
        });

        this.tableBilling = {
          headerRow: ['No', 'Status', 'Number'],
          dataRows: array
        };
      }
    })
  }

  getCountDataInMonth() {
    this.service.getCountDataInMonth(this.filter).subscribe(res => {
      if (res.status == StatusCode.success) {
        if (res.body != undefined || res.body.length == 4) {
          this.bookingNumber = Number(res.body[0].Number);
          this.containerNumber = Number(res.body[1].Number);
          this.deliveredNumber = Number(res.body[2].Number);
          this.expenseNumber = Number(res.body[3].Number);
        }
      }
    })
  }

  // get Booking Detail
  getBookingDetail(statusID: number) {
    let fromDate = this.filter.fromDate;
    let toDate = this.filter.toDate;
    let isView = true;
    this.router.navigate(["./booking-detail", statusID, fromDate, toDate, isView]);
  }

  // get Booking Not Billing status
  getNotBillingDetail(statusID: number) {
    let fromDate = this.filter.fromDate;
    let toDate = this.filter.toDate;
    let isView = false;
    this.router.navigate(["./booking-detail", statusID, fromDate, toDate, isView]);
  }

  // get billing detail by status
  getBillingDetail(statusID: number) {
    let fromDate = this.filter.fromDate;
    let toDate = this.filter.toDate;
    this.router.navigate(["./billing-detail", statusID, fromDate, toDate]);
  }

  // filter dashboard
  onClickFilter() {
    this.getCountMonthlyBooking();
    this.getCountBookingStatusInMonth();
    this.getCountDataInMonth();
    this.getCountBillingStatusInMonth();
    this.getCountBillingKPI();
  }

  // get count billing KPI by month
  getCountBillingKPI() {
    this.service.getCountBillingStatusInMonth(this.filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        let array = [];
        let No: number = 0;
        res.body.forEach(ele => {
          No = No + 1;
          ele.Number = Number(ele.Number).toLocaleString('en-US');
          let itemArrayList = [No, ele.Status, ele.Number];
          array.push(itemArrayList);
        });

        this.tableBillingKPI = {
          headerRow: ['No', 'Status', 'Number'],
          dataRows: array
        };
      }
    })
  }

  getBillingKPIDetail(id: number) {
    console.log(id);

  }
}
