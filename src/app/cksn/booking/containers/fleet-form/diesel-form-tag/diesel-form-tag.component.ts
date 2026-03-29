import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';
import { BookingModel } from 'src/app/model/booking.model';
import { ContainerDieselModel } from 'src/app/model/container_diesel.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { BookingService } from 'src/app/services/booking/booking.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { startWith, map } from 'rxjs/operators';
import { UserModel } from 'src/app/model/user.model';
import { DepartmentModel } from 'src/app/model/department.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { BaseComponent } from 'src/app/cksn/baseComponent';
import { Router } from '@angular/router';
import { DieselService } from 'src/app/services/container/container_diesel.service';
import swal from 'sweetalert2';
import { DieselLocationService } from 'src/app/services/diesel-location/diesel_location.service';
import { DieselLocationModel } from 'src/app/model/diesel_location.model';
import { ContainerModel } from 'src/app/model/container.model';
import { PreData } from 'src/app/model/pre.data';
import { PredataService } from 'src/app/services/predata/predata.service';

@Component({
  selector: 'app-diesel-form-tag',
  templateUrl: './diesel-form-tag.component.html',
  styleUrls: ['./diesel-form-tag.component.scss']
})
export class DieselFormComponent extends BaseComponent implements OnInit {
  @Input()
  container: ContainerModel;
  @Output() dieselSaved = new EventEmitter<ContainerDieselModel>();

  filter: CriterialFilter;
  dataSource: ContainerDieselModel[] = [];
  currentDate: Date = new Date();
  cksnfileList: BookingModel[] = [];
  filterCKSNFile: Observable<BookingModel[]>;
  dieselLocationList: DieselLocationModel[] = [];
  filterDieselLocation: Observable<DieselLocationModel[]>;
  dieselStatusList: PreData[] = [];
  dieselDetailForm: FormGroup;
  user: UserModel;
  department: DepartmentModel;
  fileSelected = true;
  isSave = true;
  isSaving = false;

  // diesel status
  dieselPendingStatus = Criterial.dieselPendingStatus;
  dieselPaidStatus = Criterial.dieselPaidStatus;

  constructor(
    public router: Router,
    private readonly formBuilder: FormBuilder,
    private readonly matSnackbar: MatSnackBar,
    private readonly datePip: DateFormatPipe,
    private readonly bookingService: BookingService,
    private readonly dieselService: DieselService,
    private readonly dieselLocationService: DieselLocationService,
    private readonly predataService: PredataService,
  ) { super(router) }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.department = this.user.group.department;
    this.permission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.containerPageID)[0];

    if (this.permission && this.permission.isView == true) {
      this.initForm();
      this.loadBookingFile();
      this.onLoadData();
      this.onLoadPreData();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  onLoadData() {
    if (this.container.ID) {
      this.isSaving = true;
      this.dieselService.getDieselByContainerID(this.container.ID).subscribe(res => {
        // console.log(res.body);
        this.isSaving = false;
        if (res.status == StatusCode.success) {
          this.dataSource = res.body;
        }
      });
    }
  }

  initForm() {
    let ckfile = new FormControl('', { validators: Validators.compose([Validators.required]) })
    this.dieselDetailForm = this.formBuilder.group(
      {
        CKSNFile: ckfile,
        fileEdit: ckfile,
        location: new FormControl(),
        locationEdit: new FormControl(),
        litter: new FormControl(),
        extraLitter: new FormControl(),
        unitPrice: new FormControl(),
        remark: new FormControl(),
        date: new FormControl()
      }
    );
  }

  loadBookingFile() {
    this.filter = new CriterialFilter();
    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30);
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
    let toDate = new Date();
    toDate.setDate(toDate.getDate() + 1) // to the next day
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
    // await this.onGetDepartmentByID();
    this.filter.isViewAll = this.permission.isViewAll;
    this.filter.isDepartment = this.permission.isDepartment;
    this.filter.operationID = this.user.ID;
    this.filter.groupID = this.user.group.ID;
    this.filter.departmentID = this.user.group.departmentID;
    this.bookingService.getNewBooking(this.filter).subscribe(res => {
      this.cksnfileList = [];
      if (res.status == StatusCode.success && res.body.length > 0) {
        // console.log(res.body);
        this.cksnfileList = res.body;
        if (this.fileSelected) {
          this.filterCKSNFile = this.dieselDetailForm.get('CKSNFile').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilterCKSNFile(name) : this.cksnfileList.slice())
          )
        } else {
          this.filterCKSNFile = this.dieselDetailForm.get('fileEdit').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilterCKSNFile(name) : this.cksnfileList.slice())
          )
        }
      }
    })
  }

  onFilterCKSNFile(val: string): BookingModel[] { return this.cksnfileList.filter(tem => tem.CKSNFile.toLowerCase().includes(val.toLowerCase())) }

  displayFnCKSNFile(cksnfile: BookingModel) { return cksnfile?.CKSNFile }

  onLoadPreData() {
    this.dieselLocationService.getAllDieselLocationList().subscribe(res => {
      if (res.status == StatusCode.success) {
        this.dieselLocationList = res.body;
        if (this.fileSelected) {
          this.filterDieselLocation = this.dieselDetailForm.get('location').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilterDieselLocation(name) : this.dieselLocationList.slice())
          )
        } else {
          this.filterDieselLocation = this.dieselDetailForm.get('locationEdit').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilterDieselLocation(name) : this.dieselLocationList.slice())
          )
        }
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.diesel_status).subscribe((res) => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dieselStatusList = res.body;
      }
    });
  }

  onFilterDieselLocation(val: string): DieselLocationModel[] { return this.dieselLocationList.filter(el => el.location.toLowerCase().includes(val.toLowerCase())) }

  displayDieselLocation(location: DieselLocationModel) { return location?.location }

  initFileNoAutocomplete() {
    // Initialize the autocomplete filter
    // this.filteredFileNoOptions = of(this.containerDieselData.fileNo || "").pipe(
    //   startWith(""),
    //   map((value) => this._filterFileNo(value || ""))
    // );
  }

  onSelectionFileChanged(event: any, row: ContainerDieselModel) {
    if (event.option.value) {
      let booking = event.option.value as BookingModel;
      row.CKSNFile = booking.CKSNFile;
      row.bookingID = booking.ID;
      row.booking = booking;
    }
  }

  onSelectLocationChanged(event: any, row: ContainerDieselModel) {
    if (event.option.value) {
      let dieselLocation = event.option.value as DieselLocationModel;
      row.locationID = dieselLocation.ID;
      row.dieselLocation = dieselLocation;
    }
  }

  addNewDiesel() {
    const formValues = this.dieselDetailForm.value;
    if (!formValues.CKSNFile) {
      this.matSnackbar.open("Please select File#", "Close");
      return;
    }

    if (!this.dieselDetailForm.valid) {
      this.matSnackbar.open("Please input required field!", "Close");
      return;
    }

    let bookingID: number;
    let diesel = new ContainerDieselModel();
    formValues.CKSNFile != undefined ? bookingID = formValues.CKSNFile.ID : undefined;
    diesel.CKSNFile = formValues.CKSNFile != undefined ? formValues.CKSNFile.CKSNFile : '';
    diesel.booking = formValues.CKSNFile;
    diesel.bookingID = bookingID;
    diesel.containerID = this.container.ID;
    diesel.locationID = formValues.location.ID;
    diesel.dieselLocation = formValues.location;
    diesel.litter = formValues.litter;
    diesel.extraLitter = formValues.extraLitter;
    diesel.unitPrice = formValues.unitPrice;
    diesel.remark = formValues.remark;
    diesel.date = formValues.date;

    let isExist = this.dataSource.filter(res => res.bookingID == bookingID && res.isActive == true);
    if (isExist.length > 0) {
      this.matSnackbar.open("This File# is already exist.", "Close", {
        duration: 3000,
      });
      return;
    }

    this.dataSource.push(diesel);
    this.matSnackbar.open("success", "Close", {
      duration: 3000,
    });
    this.dieselDetailForm.reset();
  }

  rowSelected = new ContainerDieselModel();
  onEditEven(row: ContainerDieselModel) {
    if (this.isSave) {
      this.isSave = false;
      this.fileSelected = false;
      this.loadBookingFile();
      row.date = this.datePip.formatdate(row.date, 'yyyy-MM-ddThh:mm');

      if (this.rowSelected == undefined) {
        this.rowSelected = row;
      }

      if (this.rowSelected != row) {
        this.rowSelected.editing = false;
        row.editing = true;
        this.rowSelected = row;
      }
      else {
        this.rowSelected.editing = true;
      }
    }
  }

  async onEnter(row: ContainerDieselModel) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row;
    }
    this.isSave = true;
    this.fileSelected = true;
    if (this.rowSelected == row) {
      this.rowSelected.editing = true;
      row.editing = false;
      this.rowSelected = row;
    }
    else {
      this.rowSelected.editing = false;
    }

    this.getTotalLiters();
  }

  onCellClick(row: ContainerDieselModel) {
    this.dataSource.filter(el => {
      if (el != row) {
        this.isSave = true;
        el.editing = false;
      }
    })
  }

  onClick_delete(row: ContainerDieselModel) {
    let indexArray = this.dataSource.indexOf(row)
    if (this.dataSource[indexArray].ID == undefined) {
      this.dataSource.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      swal({
        title: "Are you sure to delete?",
        html: "You won't be able to revert this!",
        type: 'warning',
        showCancelButton: true,
        confirmButtonClass: 'btn btn-info',
        cancelButtonClass: 'btn btn-default',
        confirmButtonText: 'Yes',
        buttonsStyling: false
      }).then((result) => {
        if (result.value) {
          this.dieselService.deleteDieselByID(row.ID).subscribe(res => {
            this.isSaving = false;
            if (res.status == StatusCode.success) {
              this.dataSource[indexArray].isActive = false;
              this.dataSource = this.dataSource.filter(res => res.isActive == true);
              this.matSnackbar.open("Diesel has been deleted", res.status, {
                duration: 4000,
              });
            } else {
              console.log(res.body);
            }
          })
        }
      });
    }
  }

  getTotalLiters(): number {
    return this.dataSource.reduce((total, item) => {
      return total + (item.litter || 0) + (item.extraLitter || 0);
    }, 0);
  }

  onClickSave_Diesel() {
    swal({
      title: "Are you sure to save?",
      html: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.isSaving = true;
        const savePromise = this.dataSource.map(diesel => {
          return new Promise<void>((resolve) => {
            try {
              if (!diesel.statusID) {
                let dieselStatus = this.dieselStatusList.filter(status => status.value.toLowerCase().includes(Criterial.dieselPendingStatus.toLowerCase()))[0];
                diesel.statusID = dieselStatus.ID;
                diesel.status = dieselStatus;
              }

              this.dieselService.saveContainerDiesel(diesel).subscribe(res => {
                this.isSaving = false;
                if (res.status == StatusCode.success) {
                  console.log(res);
                }
                resolve();
              })
            } catch (error) {
              this.matSnackbar.open("Update failed", "Close");
              resolve();
            }
          });
        })

        Promise.all(savePromise).then(async () => {
          this.matSnackbar.open("Success", "Success", {
            duration: 3000,
          });
        });
      }
    })
  }

  validateBillingData(diesel: ContainerDieselModel) {
    let status = true;

    if (!this.isSave) {
      status = false;
      this.matSnackbar.open("Please save row!", "invalid", {
        duration: 3000,
      });
    }

    return status;
  }
}
