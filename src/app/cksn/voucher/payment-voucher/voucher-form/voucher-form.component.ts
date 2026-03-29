import { Component, HostListener, OnInit, AfterViewInit } from '@angular/core';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ENTER, COMMA } from '@angular/cdk/keycodes';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UserModel } from 'src/app/model/user.model';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { Criterial } from 'src/app/services/predata/criterial';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Clipboard } from '@angular/cdk/clipboard';
import swal from 'sweetalert2';
import { VoucherModel } from 'src/app/model/voucher.model';
import { BaseComponent } from 'src/app/cksn/baseComponent';
import { PaymentVoucherPrintService } from 'src/app/cksn/print-page-component/payment-voucher-print-page';
import { CoaService } from 'src/app/services/coa/cos.service';
import { CoaModel } from 'src/app/model/coa.model';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { Observable, of } from 'rxjs';
import { map, startWith, debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { CarrierService } from 'src/app/services/carrier/carrier.service';
import { PredataService } from 'src/app/services/predata/predata.service';
import { BookingModel } from 'src/app/model/booking.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { BookingService } from 'src/app/services/booking/booking.service';
import { GroupService } from 'src/app/services/group/group.service';
import { Permission } from 'src/app/model/permission.model';
import { CarrierModel } from 'src/app/model/carrier.model';
import { VoucherServiceItemModel } from 'src/app/model/voucher_service_item.model';
import { VoucherService } from 'src/app/services/voucher/voucher.service';
import { PreData } from 'src/app/model/pre.data';
import { ThcRequestModuleRequest } from 'src/app/model/thcRequest.model';
import { ThcRequestExpenseService } from 'src/app/services/thcrequest_expense/thcrequest.service';
import { DutyTaxService } from 'src/app/services/duty_tax/duty_tax.service';
import { DutyTaxModel } from 'src/app/model/duty_tax.model';

@Component({
  selector: 'app-voucher-form',
  templateUrl: './voucher-form.component.html',
  styleUrls: ['./voucher-form.component.scss']
})
export class VoucherFormComponent extends BaseComponent implements OnInit, AfterViewInit {

  voucherRequest = new VoucherModel();
  dutyTaxList: DutyTaxModel[] = [];
  THCRequestList: ThcRequestModuleRequest[] = [];
  filter = new CriterialFilter();
  loading = false;
  // criterial: string = '';
  user: UserModel;
  permission: any;
  isSaving: boolean = false;
  isLogo: boolean = false;
  checkVoucherNo: boolean = false;
  showCopy = false;
  serviceSelected = true;
  isSaveNew: boolean = false;
  isClickSave: boolean = false;
  isEdit = "0";
  voucherServiceItem: any;
  voucherTypeList: PreData[] = [];
  voucherStatusList: PreData[] = [];
  voucherStatus: string = "";
  userName: string;
  selectedBooking: BookingModel | null = null;

  voucherDetailForm: FormGroup;
  itemDetailForm: FormGroup;
  bookingPermission: Permission;

  filteredCKSNFileNew: Observable<BookingModel[]>;
  filteredCKSNFileEdit: Observable<BookingModel[]>;
  coaList: CoaModel[] = [];
  filteredCoa: Observable<CoaModel[]>;
  carrierList: any[] = [];
  filteredCarrier: Observable<any[]>;
  selectedPaymentTo: CarrierModel[] = [];
  paymentToInputControl = new FormControl('');
  readonly separatorKeysCodes = [ENTER, COMMA];
  private readonly voucherLogoTypes = new Set(['PV', 'PCV', 'JV']);

  constructor(
    public router: Router,
    private readonly activateRoute: ActivatedRoute,
    private readonly fb: FormBuilder,
    private readonly clipboard: Clipboard,
    private readonly matSnackbar: MatSnackBar,
    private readonly printService: PaymentVoucherPrintService,
    private readonly coaService: CoaService,
    private readonly carrierService: CarrierService,
    private readonly predataService: PredataService,
    private readonly datePip: DateFormatPipe,
    private readonly bookingService: BookingService,
    private readonly groupService: GroupService,
    private readonly voucherService: VoucherService,
    private readonly thcRequestService: ThcRequestExpenseService,
    private readonly dutyTaxService: DutyTaxService,
  ) {
    super(router);
  }

  async ngOnInit(): Promise<void> {
    this.user = this.session.getLoginSession() as UserModel;
    this.userName = this.formatUserName(this.user);
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.voucherPageID);
    this.voucherRequest.user = this.user;
    this.voucherRequest.userID = this.user.ID;

    if (this.permission && this.permission.isView) {
      this.initForm();
      await this.onLoadData();
      this.getBookingFileList();
      this.getCoaList();
      this.onLoadPreData();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initForm() {
    this.voucherDetailForm = this.fb.group({
      VoucherRef: new FormControl(),
      paymentTo: new FormControl(),
      voucher_date: new FormControl()
    });

    this.itemDetailForm = this.fb.group({
      coa: ['', Validators.required],
      coaEdit: ['', Validators.required],
      description: ['', Validators.required],
      amount_dr: [0, [Validators.min(0)]],
      amount_cr: [0, [Validators.min(0)]],
      file: [''],
      fileEdit: ['']
    });
  }

  ngAfterViewInit(): void {
    if (this.isEdit == '0') {
      this.voucherRequest.voucherStatusID = Criterial.voucher_status_draftID;
      this.voucherStatus = Criterial.status_draft;

      if (this.voucherRequest.voucher_date == undefined) {
        this.voucherDetailForm.get("voucher_date").setValue(new Date());
      }
    }
  }

  async onLoadData(): Promise<void> {
    try {
      const typeParam = this.activateRoute.snapshot.queryParamMap.get('type');
      const isSaveNew = this.activateRoute.snapshot.queryParamMap.get('isSaveNew');
      const idParam = this.activateRoute.snapshot.paramMap.get('id');

      // ===== New Voucher =====
      const decodedType = this.safeDecode(typeParam);
      const voucherTypeId = Number(decodedType);
      this.isSaveNew = isSaveNew === 'true';

      if (voucherTypeId) {
        this.voucherRequest.voucherTypeID = voucherTypeId;
        return;
      }

      // ===== Edit Voucher =====
      if (!idParam) return;

      this.isSaving = true;
      this.isEdit = '1';
      const id = Number(idParam);

      const res = await this.voucherService.getPaymentVoucherByID(id).toPromise();

      if (res?.status === StatusCode.success && res.body?.length) {
        this.voucherRequest = res.body[0] as VoucherModel;
        this.populateVoucher(res.body[0]);
      }

    } catch (error) {
      console.error('Error loading voucher:', error);
      this.matSnackbar.open('Failed to get voucher.', 'Close', { duration: 4000 });
    } finally {
      this.isSaving = false;
    }
  }

  private safeDecode(value: string | null): string | null {
    try {
      return value ? atob(value) : null;
    } catch {
      return null;
    }
  }

  private populateVoucher(voucher: VoucherModel): void {
    this.voucherRequest = voucher;

    if (voucher.paymentToList && voucher.paymentToList.length) {
      this.selectedPaymentTo = voucher.paymentToList
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map(pt => pt.carrier)
        .filter(c => !!c) as CarrierModel[];
    } else if (voucher.paymentTo) {
      this.selectedPaymentTo = [voucher.paymentTo];
    }

    this.voucherDetailForm.patchValue({
      VoucherRef: voucher.VoucherRef ?? '',
      voucher_date: voucher.voucher_date ? new Date(voucher.voucher_date) : null
    });

    const user = voucher.user;
    if (user?.firstName && user?.lastName) {
      this.userName = this.formatUserName(user);
    }
  }

  async onLoadPreData() {
    this.predataService.getPreDefinedsByCriterial(Criterial.voucher_type).subscribe(async res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.voucherTypeList = res.body;
        this.voucherRequest.voucherType = res.body.find(el => el.ID == this.voucherRequest.voucherTypeID);

        if (this.isEdit == "0") {
          this.voucherRequest.isLogo = await this.isVoucherLogo(this.voucherRequest.voucherType?.type);
        }
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.voucher_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.voucherStatusList = res.body;
      }
    })

    // get carrier list
    this.carrierService.getAllCarriers().subscribe(res => {
      if (res.status === StatusCode.success) {
        this.carrierList = res.body;
        this.filteredCarrier = this.paymentToInputControl.valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : ''),
          map(name => this.onFilteredCarrier(name.trim()))
        );
      }
    });
  }

  async getBookingFileList() {
    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate());
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
    let toDate = new Date();
    toDate.setDate(toDate.getDate());
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");

    await this.onGetDepartmentByID();
    // await this.onGetBillingType();
    this.filter.isViewAll = this.bookingPermission.isViewAll;
    this.filter.isDepartment = this.bookingPermission.isDepartment;
    this.filter.operationID = this.user.ID;
    this.filter.groupID = this.user.group.ID;
    this.filter.departmentID = this.user.group.departmentID;

    this.initFileSearch();
  }

  displayFnCKSNFile(cksnfile: BookingModel) { return cksnfile ? cksnfile.CKSNFile : undefined; }

  initFileSearch(): void {
    const searchFn = (value: any): Observable<BookingModel[]> => {
      const keyword = (typeof value === 'string' ? value : value?.CKSNFile ?? '').trim();
      if (!keyword) return of([]);
      const searchFilter = { ...this.filter, CKSNFile: keyword };
      return this.bookingService.getBookingByFileVoucher(searchFilter).pipe(
        map(res => res.status === StatusCode.success ? res.body as BookingModel[] : [])
      );
    };

    this.filteredCKSNFileNew = this.itemDetailForm.get('file').valueChanges.pipe(
      startWith(''),
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => searchFn(value))
    );

    this.filteredCKSNFileEdit = this.itemDetailForm.get('fileEdit').valueChanges.pipe(
      startWith(''),
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => searchFn(value))
    );
  }

  displayFnFile(val: BookingModel | string): string {
    if (!val) return '';
    return typeof val === 'string' ? val : val.CKSNFile;
  }

  onFileNewSelected(event: any): void {
    const booking: BookingModel = event.option.value;
    this.itemDetailForm.get('file')?.setValue(booking.CKSNFile, { emitEvent: false });
    this.selectedFileBooking = booking;
  }

  onFileEditSelected(event: any, row: VoucherServiceItemModel): void {
    const booking: BookingModel = event.option.value;
    row.booking = booking;
    row.bookingID = booking.ID;
    this.itemDetailForm.get('fileEdit')?.setValue(booking.CKSNFile, { emitEvent: false });
  }

  onFilteredCarrier(val: string): CarrierModel[] {
    const selectedIDs = new Set(this.selectedPaymentTo.map(c => c.ID));
    return this.carrierList.filter(car =>
      !selectedIDs.has(car.ID) &&
      (car.company?.toLowerCase().includes(val.toLowerCase()) || car.name?.toLowerCase().includes(val.toLowerCase()))
    );
  }

  displayFnCarrier(carrier: CarrierModel) {
    return carrier ? carrier.iata ? carrier.iata + "-" + (carrier.code ? carrier.code : "") + "(" + carrier.company.toUpperCase() + ")" : carrier.company.toUpperCase() : "";
  }

  // filter booking by CKSNFile
  // async onSearchFile() {
  //   if (this.voucherDetailForm.value.CKSNFile.ID == undefined) {
  //     this.filter.CKSNFile = this.voucherDetailForm.value.CKSNFile.trim();
  //   } else {
  //     this.filter.CKSNFile = this.voucherDetailForm.value.CKSNFile.CKSNFile.trim();
  //   }

  //   this.bookingService.getBookingByFileVoucher(this.filter).subscribe(async res => {
  //     if (res.status == StatusCode.success && res.body.length > 0) {
  //       for (let index in res.body) {
  //         res.body[index].container = res.body[index].container.filter(res => res.isActive == 1);
  //       }

  //       let existing = this.cksnFileList.filter(ex => ex.ID == res.body[0].ID);
  //       if (existing.length == 0) {
  //         this.cksnFileList.unshift(res.body[0]);
  //       } else {
  //         let indexArray = this.cksnFileList.indexOf(existing[0]);
  //         this.cksnFileList.splice(indexArray, 1);
  //         this.cksnFileList.unshift(res.body[0]);
  //       }

  //       this.filterCKSNFile = this.voucherDetailForm.get('CKSNFile').valueChanges.pipe(
  //         startWith(''),
  //         map(value => typeof value === 'string' ? value : value ? value.name : ''),
  //         map(name => name ? this.onFilterCKSNFile(name) : this.cksnFileList.slice())
  //       )
  //     }
  //   });
  // }

  // get department by id
  onGetDepartmentByID(): Promise<void> {
    return new Promise(resolve => {
      this.groupService.getPermissionByGroupID(this.user.group.ID).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.bookingPermission = res.body[0].groupPermission.find(res => res.pageID == Criterial.bookingsPageID);
          resolve();
        }
      })
    });
  }

  //on select CKSNFile change
  async onSelectionCKSNFileChanged(event: any) {
    let booking = event.option.value as BookingModel;
    this.selectedBooking = booking;
    this.voucherDetailForm.get("VoucherRef").setValue(booking.CKSNFile);
    this.voucherRequest.VoucherRef = booking.CKSNFile;

    this.voucherRequest.voucherService = [];
    this.getDutyTaxRequestList(booking.ID);
    this.getTHCRequestList(booking.ID);
  }

  async getDutyTaxRequestList(bookingID: number) {
    try {
      this.THCRequestList = [];
      const res = await this.dutyTaxService.getDutyTaxByBookingID(bookingID).toPromise();

      if (res?.status === StatusCode.success && res.body?.length) {
        this.dutyTaxList = res.body as DutyTaxModel[];
        this.onLinkDutyTaxVoucher();
      }

    } catch (error) {
      console.error('Error loading Duty Tax Request:', error);
      this.matSnackbar.open('Failed to get Duty Tax Request.', 'Close', { duration: 4000 });
    }
  }

  async getTHCRequestList(bookingID: number) {
    try {
      this.THCRequestList = [];
      const res = await this.thcRequestService.getThcRequestByBookingID(bookingID).toPromise();

      if (res?.status === StatusCode.success && res.body?.length) {
        this.THCRequestList = res.body as ThcRequestModuleRequest[];
        this.onLinkThcRequestVoucher();
      }

    } catch (error) {
      console.error('Error loading THC Request:', error);
      this.matSnackbar.open('Failed to get THC Request.', 'Close', { duration: 4000 });
    }
  }

  async onLinkThcRequestVoucher() {
    const thcRequest = this.THCRequestList[0] as ThcRequestModuleRequest;
    const booking = this.selectedBooking;
    let thcRequestServiceList = thcRequest.thcRequestcarrier.filter(el => el.amount > 0);

    // Container-assignment records have serviceItemID == null; check all of them have a containerID
    const containerItems = thcRequest.thcRequestcarrier.filter(el => el.serviceItemID == null);
    const allHaveContainer = containerItems.length > 0 &&
      containerItems.every(el => el.containerID != null && el.containerID !== 0);

    if (allHaveContainer) {
      const itemsWithContainer = thcRequest.thcRequestcarrier.filter(el => !!el.containerID);
      const containerCount = itemsWithContainer.length;
      const thcAmount = itemsWithContainer.reduce((sum, el) => sum + (el.amount || 0), 0) / containerCount;
      thcRequestServiceList.push({
        serviceItem: { coa: { Coa_name: 'DEPOSIT' } as CoaModel, serviceName: 'DEPOSIT' } as any,
        amount: thcAmount,
        quantity: containerCount,
      } as any);
    }

    thcRequestServiceList.forEach(async s => {
      // find voucher service match with THC service
      const voucherService = this.coaList.find(el => el.Coa_name?.toLowerCase() == s.serviceItem?.coa?.Coa_name?.toLowerCase());
      const description: string = `Payment for ${s?.serviceItem?.serviceName}: ${booking?.customer?.name}, ${booking.commodity}, ${thcRequest?.memo} `;

      if (!voucherService) return;

      const serviceItem = new VoucherServiceItemModel();
      serviceItem.coa = voucherService;
      serviceItem.coaID = voucherService?.ID;
      serviceItem.description = description ?? '';
      serviceItem.amount_dr = Number.parseFloat((Number(s.quantity * s.amount) || 0).toFixed(2));
      serviceItem.amount_cr = Number(0) || 0;

      const isValid = await this.onValidationVoucher(serviceItem);

      if (!isValid) return;

      this.voucherRequest.voucherService.push(serviceItem);
    });
  }

  async onLinkDutyTaxVoucher() {
    const dutyTax = this.dutyTaxList[0] as DutyTaxModel;
    const booking = this.selectedBooking;
    let dutyTaxServiceList = dutyTax.dutyTaxService.filter(el => el.amountKH > 0);

    dutyTaxServiceList.forEach(async s => {
      // find voucher service match with THC service
      const voucherService = this.coaList.find(el => el.Coa_name?.toLowerCase() == s.serviceItem?.coa?.Coa_name?.toLowerCase());
      const description: string = `Payment for ${s.serviceItem?.En_name} 1$=${dutyTax?.rateAmount} R${dutyTax?.KHRAmount?.toLocaleString('en-US')} Cust: ${booking?.customer?.name}, ${booking?.commodity} ${booking?.CKSNFile}`;

      if (!voucherService) return;

      const serviceItem = new VoucherServiceItemModel();
      serviceItem.coa = voucherService;
      serviceItem.coaID = voucherService?.ID;
      serviceItem.description = description ?? '';
      serviceItem.amount_dr = Number.parseFloat((Number(s.amountKH / dutyTax.rateAmount) || 0).toFixed(2));
      serviceItem.amount_cr = Number(0) || 0;

      const isValid = await this.onValidationVoucher(serviceItem);

      if (!isValid) return;

      this.voucherRequest.voucherService.push(serviceItem);
    })
  }

  // onGenerateVoucherDescription() {
  //   const dutyTax = this.dutyTaxList[0] as DutyTaxModel;
  //   const booking = this.voucherRequest.booking as BookingModel;

  //   const description: string = `Payment for Duty Tax 1$=${dutyTax?.rateAmount} R${dutyTax?.KHRAmount?.toLocaleString('en-US')} Cust: ${booking?.customer?.name}, ${booking?.commodity} ${booking?.CKSNFile}`;

  //   this.itemDetailForm.patchValue({
  //     description: description
  //   });
  // }


  onSelectionCarrierChanged(event: any) {
    const carrier = event.option.value as CarrierModel;
    if (!this.selectedPaymentTo.find(c => c.ID === carrier.ID)) {
      this.selectedPaymentTo.push(carrier);
      this.voucherRequest.paymentTo = this.selectedPaymentTo[0];
      this.voucherRequest.paymentToID = this.selectedPaymentTo[0].ID;
    }
    this.paymentToInputControl.setValue('');
  }

  removePaymentTo(carrier: CarrierModel): void {
    this.selectedPaymentTo = this.selectedPaymentTo.filter(c => c.ID !== carrier.ID);
    this.voucherRequest.paymentTo = this.selectedPaymentTo[0] ?? null;
    this.voucherRequest.paymentToID = this.selectedPaymentTo[0]?.ID ?? null;
    // Re-trigger filter so the removed carrier appears in the list again
    this.paymentToInputControl.setValue(this.paymentToInputControl.value);
  }


  getCoaList() {
    this.coaService.getAllCoas().subscribe(res => {
      if (res.status === StatusCode.success) {
        this.coaList = res.body as CoaModel[];

        const controlName = this.serviceSelected ? 'coa' : 'coaEdit';
        this.filteredCoa = this.itemDetailForm.get(controlName).valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value?.Coa_code ?? ''),
          map(name => name ? this.onFilterCoa(name) : this.coaList.slice())
        );
      }
    });
  }

  onFilterCoa(val: string): CoaModel[] {
    const search = val.toLowerCase();
    return this.coaList.filter(c =>
      c.Coa_code?.toLowerCase().includes(search) || c.Coa_name?.toLowerCase().includes(search)
    );
  }

  displayCoa(coa: CoaModel): string { return coa ? `${coa.Coa_code} - ${coa.Coa_name}` : ''; }

  onAmountDrInput(): void {
    this.itemDetailForm.get('amount_cr')?.setValue(0, { emitEvent: false });
  }

  onAmountCrInput(): void {
    this.itemDetailForm.get('amount_dr')?.setValue(0, { emitEvent: false });
  }

  async onAddItem(): Promise<void> {
    const voucherForm = this.itemDetailForm.value;

    const serviceItem = new VoucherServiceItemModel();
    serviceItem.coa = voucherForm.coa;
    serviceItem.coaID = voucherForm.coa?.ID ?? null;
    serviceItem.description = voucherForm.description?.trim() ?? '';
    serviceItem.amount_dr = Number.parseFloat((Number(voucherForm.amount_dr) || 0).toFixed(2));
    serviceItem.amount_cr = Number.parseFloat((Number(voucherForm.amount_cr) || 0).toFixed(2));
    serviceItem.bookingID = this.selectedFileBooking?.ID ?? null;
    serviceItem.booking = this.selectedFileBooking ?? undefined;

    const isValid = await this.onValidationVoucher(serviceItem);

    if (!isValid) return;

    serviceItem.sortOrder = this.voucherRequest.voucherService.length + 1;
    this.voucherRequest.voucherService.push(serviceItem);

    this.itemDetailForm.reset();
    this.selectedFileBooking = null;
    this.voucherServiceItem = null;
  }

  async onValidationVoucher(serviceItem: VoucherServiceItemModel): Promise<boolean> {

    if (!serviceItem.coaID) {
      this.matSnackbar.open('Account is required!', 'Close');
      return false;
    }

    if (serviceItem.amount_dr <= 0 && serviceItem.amount_cr <= 0) {
      this.matSnackbar.open("Amount must be greater than 0", 'Close');
      return false;
    }

    return true;
  }

  rowSelected = new VoucherServiceItemModel();
  selectedFileBooking: BookingModel | null = null;
  onClickRow(row: VoucherServiceItemModel): void {
    if (!row.editing && this.rowSelected?.editing) {
      this.onEnter(this.rowSelected);
    }
  }

  onEditEven(row: VoucherServiceItemModel): void {
    if (this.rowSelected?.editing && this.rowSelected !== row) {
      this.rowSelected.editing = false;
    }

    row.editing = true;
    this.rowSelected = row;
    this.serviceSelected = false;
    this.getCoaList();
    this.itemDetailForm.get('fileEdit')?.setValue(row.booking?.CKSNFile ?? '');
  }

  async onEnter(row: VoucherServiceItemModel): Promise<void> {
    row.editing = false;
    this.rowSelected = row;
    this.serviceSelected = true;
    this.getCoaList();
    this.getTotalDR();
    this.getTotalCR();
  }

  onClick_deleteService(element: VoucherServiceItemModel) {
    let indexArray = this.voucherRequest.voucherService.indexOf(element)
    if (this.voucherRequest.voucherService[indexArray].ID == undefined) {
      this.voucherRequest.voucherService.splice(indexArray, 1);
      this.showSuccess("Deleted");
    }
    else {
      this.voucherRequest.voucherService[indexArray].isActive = false;
      this.voucherRequest.voucherService = this.voucherRequest.voucherService.filter(res => res.isActive == true);
      this.showSuccess("Deleted");
    }

    this.getTotalDR();
    this.getTotalCR();
  }

  getTotalDR(): number {
    const total = this.voucherRequest.voucherService.reduce((sum, item) => sum + (item.amount_dr || 0), 0);
    return Math.round(total * 100) / 100;
  }

  getTotalCR(): number {
    const total = this.voucherRequest.voucherService.reduce((sum, item) => sum + (item.amount_cr || 0), 0);
    return Math.round(total * 100) / 100;
  }

  isBalanced(): boolean {
    return this.getTotalDR() === this.getTotalCR();
  }

  copyText(text: string, val: string) {
    if (!text || !text.trim()) {
      this.matSnackbar.open("Nothing to copy", "Close", { duration: 3000 });
      return;
    }

    this.clipboard.copy(text);
    this.matSnackbar.open(`Payment ${val} copied`, "Close", { duration: 3000 });
  }

  onClickDraft() {
    this.voucherStatus = Criterial.status_draft;
    this.isClickSave = false;
    this.onClickSave();
  }

  // checking status
  onClickComplete() {
    this.voucherStatus = Criterial.status_complete;
    this.isClickSave = true;
    this.onClickSave();
  }

  // save payment voucher
  async onClickSave(): Promise<boolean> {
    await this.getVoucherStatus();
    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    let voucherForm = this.voucherDetailForm.value;

    this.voucherRequest.VoucherRef = voucherForm.voucherRef?.trim() ?? '';
    this.voucherRequest.amount_dr_total = this.getTotalDR();
    this.voucherRequest.amount_cr_total = this.getTotalCR();
    this.voucherRequest.voucher_date = new Date(voucherForm.voucher_date);
    this.voucherRequest.modified_at = newDate;
    this.voucherRequest.modified_by = this.formatUserName(this.user);

    // Map selected carriers to paymentToList for junction table
    this.voucherRequest.paymentToList = this.selectedPaymentTo.map((carrier, index) => ({
      voucherID: this.voucherRequest.ID,
      carrierID: carrier.ID,
      carrier,
      sortOrder: index
    }));

    let isValid = await this.validateVoucher(this.voucherRequest);

    if (!isValid) return false;

    // Confirm dialog
    if (!this.isSaveNew) {
      const result = await swal({
        title: `Are you sure to ${this.voucherStatus}?`,
        html: "You won't be able to revert this!",
        type: 'warning',
        showCancelButton: true,
        confirmButtonClass: 'btn btn-info',
        cancelButtonClass: 'btn btn-default',
        confirmButtonText: 'Yes',
        buttonsStyling: false
      });

      if (!result.value) return false;
    }

    this.isSaving = true;

    try {
      const res = await this.voucherService
        .saveVoucherRequest(this.voucherRequest)
        .toPromise();

      this.isSaving = false;

      if (res?.status === StatusCode.success) {
        this.voucherRequest = res.body[0] as VoucherModel;
        this.isEdit = '1';
        this.showSuccess(res.status);

        if (this.isClickSave) {
          this.isSaveNew = false;
          return;
        }

        this.router.navigate(["/voucher-summary"]);

      } else {
        this.showError('Failed to create voucher.');
      }

    } catch (error) {
      this.isSaving = false;
      console.error('Error creating voucher', error);
      this.showError('Failed to create voucher.');
    }

    return true;
  }

  private async validateVoucher(voucher: VoucherModel): Promise<boolean> {

    if (!voucher.voucherService?.length) {
      return this.showError('Please add voucher service!');
    }

    if (!voucher.voucherTypeID) {
      return this.showError('Payment Voucher Type is Empty');
    }

    // if (!voucher.bookingID) {
    //   return this.showError('Please add booking file!');
    // }

    if (!this.selectedPaymentTo.length) {
      return this.showError('Please add Payment To!');
    }

    if (voucher.amount_dr_total !== voucher.amount_cr_total) {
      return this.showError('Total amount DR and CR must be equal!');
    }

    return true;
  }

  private showSuccess(message: string): void {
    this.matSnackbar.open(message, 'Close', { duration: 3000 });
  }

  private showError(message: string): boolean {
    this.matSnackbar.open(message, 'Close', { duration: 4000 });
    return false;
  }

  private async getVoucherStatus(): Promise<void> {

    const statusMap: Record<string, any> = {
      [Criterial.status_draft]: Criterial.voucher_status_draftID,
      [Criterial.status_complete]: Criterial.voucher_status_completeID
    };

    const statusId = statusMap[this.voucherStatus] || null;

    this.voucherRequest.voucherStatusID = statusId;

    this.voucherRequest.voucherStatus = this.voucherStatusList.find(s => s.ID === statusId) || null;
  }

  private formatUserName(user: UserModel): string {
    if (!user || !user.firstName || !user.lastName) return '';

    const last = user.lastName.toUpperCase();
    const first = user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
    return `${first} ${last}`;
  }

  // key enter to add payment voucher
  onEnterAddItem(event: KeyboardEvent) {
    event.preventDefault();
  }

  onClickDownload() {
    this.voucherRequest.isDownload = true;
    this.printService.printPaymentVoucher(this.voucherRequest);
  }

  onClickPrint() {
    this.voucherRequest.isDownload = false;
    this.printService.printPaymentVoucher(this.voucherRequest);
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)
      this.onClickPrint(); // Call your function when Ctrl + P is pressed

    } else if (event.key === "Escape") {
      this.router.navigate(["./voucher-summary"]);
    }
  }

  // save new voucher
  async onClickSaveNew() {
    this.isSaveNew = true;
    this.isClickSave = false;
    this.voucherStatus = Criterial.status_complete;

    const saved = await this.onClickSave();
    if (!saved) return;

    const voucherTypeID = this.voucherRequest.voucherTypeID;
    const voucherType = this.voucherRequest.voucherType;

    this.voucherRequest = new VoucherModel();
    this.voucherRequest.voucherTypeID = voucherTypeID;
    this.voucherRequest.voucherType = voucherType;
    this.voucherRequest.voucherStatusID = Criterial.voucher_status_draftID;
    this.voucherStatus = Criterial.status_draft;
    this.isEdit = "0";

    this.voucherDetailForm.patchValue({
      CKSNFile: null,
      paymentTo: null,
      voucher_date: null
    });

    this.voucherRequest.voucher_date = new Date();
    this.voucherDetailForm.get("voucher_date").setValue(new Date());

    this.router.navigate(["/voucher-form/create"], {
      queryParams: {
        "type": btoa(voucherTypeID?.toString() ?? ''),
        "isSaveNew": this.isSaveNew
      }
    });
  }

  async isVoucherLogo(type: string): Promise<boolean> {
    return this.voucherLogoTypes.has(type);
  }

  async onVoucherTypeChange(typeID: number) {
    this.voucherRequest.voucherTypeID = typeID;
    this.voucherRequest.voucherType = this.voucherTypeList.find(t => t.ID === typeID);
    this.voucherRequest.isLogo = await this.isVoucherLogo(this.voucherRequest.voucherType?.type);
  }

  onDropRow(event: CdkDragDrop<VoucherServiceItemModel[]>): void {
    moveItemInArray(this.voucherRequest.voucherService, event.previousIndex, event.currentIndex);

    // Assign sortOrder based on new index for every item
    this.voucherRequest.voucherService.forEach((item, index) => {
      item.sortOrder = index + 1;
    });

    // Persist only items already saved in DB (have an ID)
    const savedItems = this.voucherRequest.voucherService
      .filter(item => item.ID)
      .map(item => ({ ID: item.ID, sortOrder: item.sortOrder }));

    if (savedItems.length === 0) return;

    this.voucherService.updateVoucherServiceOrder(savedItems).subscribe({
      error: (err) => {
        console.error('Failed to save row order:', err);
        this.matSnackbar.open('Failed to save row order.', 'Close', { duration: 3000 });
      }
    });
  }
}