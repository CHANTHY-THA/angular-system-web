import { Component, HostListener, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { startWith, map } from 'rxjs/operators';
import { BookingModel } from 'src/app/model/booking.model';
import { ContainerModel } from 'src/app/model/container.model';
import { CustomerModel } from 'src/app/model/customer.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { PreData } from 'src/app/model/pre.data';
import { ThcRequestModuleRequest } from 'src/app/model/thcRequest.model';
import { ThcRequestCarrierModel } from 'src/app/model/thcRequestCarrier.model';
import { ThcPreDataModule } from 'src/app/model/thcpredata.model';
import { UserModel } from 'src/app/model/user.model';
import { BookingService } from 'src/app/services/booking/booking.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { ThcPredataService } from 'src/app/services/thcrequest_expense/thcpredata.service';
import { ThcRequestExpenseService } from 'src/app/services/thcrequest_expense/thcrequest.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { SessionManagement } from 'src/app/utilities/session_management';
import { PrintPageComponentService } from '../../print-page-component/print-page-component';
import swal from 'sweetalert2';
import { ThcSaleService } from 'src/app/services/thcrequest_expense/thcSaleService.service';
import { ThcSaleServiceModel } from 'src/app/model/thcSaleService.model';
import { FileUploadModel } from 'src/app/model/file_upload.model';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { FileUploadService } from 'src/app/services/file_upload/file_upload.service';
import { VoucherModel } from 'src/app/model/voucher.model';
import { VoucherService } from 'src/app/services/voucher/voucher.service';

@Component({
  selector: 'app-thc-form',
  templateUrl: './thc-form.component.html',
  styleUrls: ['./thc-form.component.scss']
})
export class ThcFormComponent implements OnInit {
  // file upload
  selectedFiles: (File & { progress: number })[] = [];
  progress = 0;
  message = '';
  isDraggingOver = false;

  isSaving = false;
  thcDetailForm: FormGroup
  thcRequest = new ThcRequestModuleRequest()
  cksnfileList: BookingModel[] = []
  containerList: ContainerModel[]
  filtercksnfile: Observable<BookingModel[]>;
  filterCarrierThc: Observable<ThcSaleServiceModel[]>;
  carrierThcList: ThcSaleServiceModel[] = [];
  thcPredataList: ThcPreDataModule[];
  uploadedFiles: FileUploadModel[] = [];
  existingFiles: FileUploadModel[] = [];
  // voucherStatusList: PreData[] = [];
  // voucherTypeList: PreData[] = [];
  // voucherLogoTypes = new Set(['PCV', 'JV']);
  // voucherType: PreData;

  qty = 1;
  criterial = '';
  isEdit = "0";
  isSelectionEdit = false;
  isLinkPaymentVoucher: boolean = false;

  userName = ''
  department = ''
  approveBy = ''
  approvedDate: Date
  thcExpenseStatus = '';
  thcStatusID: number
  permissionList = []
  activeBtn: string;
  unActiveBtn: string;
  isSelectSatus = true
  totalThcAmount = 0;
  totalCarrThcAmount = 0;
  totalAmount = 0;
  grandTotalAmount = 0;
  myOldRremark = '';
  thcShippingMode = [];
  containerLength = 0;
  maxFiles: number = 5;
  maxSizeMB: number = 5;

  thcStatusCompleteID = Criterial.expense_status_completed;
  thcStatusApproveID = Criterial.expense_status_approved;
  thcStatusSubmitID = Criterial.expense_status_submitted;
  thcStatusDraftID = Criterial.expense_status_draft;
  thcStatusRejectID = Criterial.expense_status_reject;

  customer: String
  consignee: String
  shipper: String
  carrier: String
  portPol: String
  portPod: String
  shippingMode: String
  commodity: String
  etaPOD: any
  etdPOL: any
  mbl: string = "N/A";
  hbl: string = "N/A";
  bookingNumber: string = "N/A";
  mode_type: string;
  checkShippingMode: boolean = false;
  land_air_export = "Land/Air Export";
  air_export = "Air Export";

  filter: CriterialFilter;
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  user: UserModel;
  private readonly allowedExtensions = ['pdf', 'png', 'jpg', 'jpeg'];
  pathName = 'file_upload_thc';

  constructor(
    private readonly bookingService: BookingService,
    private readonly _dateFormatPipe: DateFormatPipe,
    private readonly formBuilder: FormBuilder,
    private readonly matSnackbar: MatSnackBar,
    private readonly thcrequestService: ThcRequestExpenseService,
    private readonly activateRoute: ActivatedRoute,
    public router: Router,
    private readonly predataService: PredataService,
    private readonly thcpredataService: ThcPredataService,
    private readonly printThcRequestService: PrintPageComponentService,
    private readonly thcSaleService: ThcSaleService,
    private readonly fileUploadService: FileUploadService,
    private readonly voucherService: VoucherService
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.thcRequestID);
    let per = this.permission;
    this.thcRequest.operationID = this.user.ID;
    if (this.permission?.isView) {
      this.initForm();
      this.loadNewBooking();
      this.onLoadData();
      this.onLoadCarrier();
      this.onLoadThcService();
      this.onLoadPreData();

      // Operation permission
      if (per.isSubmit || per.isDraft) {
        this.activeBtn = Criterial.status_submit;
        this.unActiveBtn = Criterial.status_draft;
        this.permissionList.push(Criterial.status_draft, Criterial.status_submit);
      }

      // Management
      if (per.isApprove) {
        this.activeBtn = Criterial.status_approve;
        this.unActiveBtn = Criterial.status_reject;
        this.permissionList.push(this.unActiveBtn, Criterial.status_approve);
      }

      // Accounting
      if (per.isComplete) {
        this.activeBtn = Criterial.status_complete;
        this.permissionList.push(Criterial.status_complete);
      }

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  selectFile(event: any): void {
    const files: FileList = event.target.files;
    if (files && files.length > 0) {
      this.handleFiles(files);
    }
  }

  getFilePreview(file: any): string {
    const fileName = file.serviceID ? file.fileName : file.name;
    const extension = fileName?.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'pdf':
        return '../../../../assets/img/pdf.png';
      case 'png':
      case 'jpg':
      case 'jpeg':
        return '../../../../assets/img/files-image.svg';
      default:
        return '../../../../assets/img/files-image.svg';
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingOver = false;
  }

  // Shared function to process files
  handleFiles(files: FileList): void {
    const maxSizeBytes = this.maxSizeMB * 1024 * 1024; // 5 MB in bytes
    // Calculate total existing files (both uploaded and being selected)
    const existingCount = (this.existingFiles?.length || 0) + this.selectedFiles.length;

    // Check if already at max files
    if (existingCount >= this.maxFiles) {
      this.matSnackbar.open(
        `Maximum ${this.maxFiles} files allowed! You already have ${existingCount} file(s).`,
        'Close',
        { duration: 3000 }
      );
      return;
    }

    const validFiles: any[] = [];
    const errors: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileExt = file.name.split('.').pop()?.toLowerCase();

      // Check for duplicate files in new selections
      const isDuplicateInNew = this.selectedFiles.some(existingFile => existingFile.name === file.name);
      if (isDuplicateInNew) {
        errors.push(`"${file.name}" is already added`);
        continue;
      }

      // Check for duplicate files in existing files
      const isDuplicateInExisting = this.existingFiles?.some(existingFile => existingFile.fileName === file.name);
      if (isDuplicateInExisting) {
        errors.push(`"${file.name}" already exists in uploaded files`);
        continue;
      }

      // Validate file extension
      if (!fileExt || !this.allowedExtensions.includes(fileExt)) {
        errors.push(`"${file.name}" - Invalid file type. Only PDF and images (PNG, JPG, JPEG) are allowed`);
        continue;
      }

      // Validate file size (5 MB limit)
      if (file.size > maxSizeBytes) {
        const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
        errors.push(`"${file.name}" - File too large (${fileSizeMB} MB). Maximum size is ${this.maxSizeMB} MB`);
        continue;
      }

      // Check if adding this file would exceed max files
      if (existingCount + validFiles.length >= this.maxFiles) {
        errors.push(`Cannot add more files. Maximum ${this.maxFiles} files allowed (${existingCount} already added)`);
        break;
      }

      // File is valid, add progress property and push to valid files
      (file as any).progress = 0;
      validFiles.push(file);
      this.simulateFileProgress(file);
    }

    // Add valid files to selected files
    this.selectedFiles = [...this.selectedFiles, ...validFiles];

    // Show error messages if any files were rejected
    if (errors.length > 0) {
      const errorMessage = errors.join('\n');
      this.matSnackbar.open(errorMessage, 'Close', {
        panelClass: ['error-snackbar']
      });
    }
  }

  // Add validation summary method
  getValidationSummary(): string {
    return `Allowed: PDF and Images (PNG, JPG, JPEG) | Max 5 files | Max 5 MB per file`;
  }

  removeFile(index: number, stopPropagation: boolean = false): void {
    if (stopPropagation) {
      event?.stopPropagation();
    }
    this.selectedFiles.splice(index, 1);
    this.message = `File removed. (${this.selectedFiles.length}/5)`;
  }

  // Calculate total files (existing + new)
  getTotalFileCount(): number {
    return (this.existingFiles?.length || 0) + (this.selectedFiles?.length || 0);
  }

  // Check if can add more files
  canAddMoreFiles(): boolean {
    return this.getTotalFileCount() < 5;
  }

  // Handle dropped files
  onFileDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver = false;

    // Check if at max capacity
    if (this.getTotalFileCount() >= 5) {
      this.matSnackbar.open('Maximum 5 files allowed! Please remove some files first.', 'Close', {
        duration: 3000
      });
      return;
    }

    if (event.dataTransfer && event.dataTransfer.files.length > 0) {
      this.handleFiles(event.dataTransfer.files);
    }
  }

  // Prevent browser from opening file
  onDragOver(event: DragEvent): void {
    event.preventDefault();

    // Only show drag over effect if not at max capacity
    if (this.getTotalFileCount() < 5) {
      this.isDraggingOver = true;
    }
  }
  // Get remaining file slots
  getRemainingSlots(): number {
    return Math.max(0, 5 - this.getTotalFileCount());
  }

  simulateFileProgress(file: any): void {
    const interval = setInterval(() => {
      if (file.progress < 100) {
        // Increase progress by random amount between 5-15%
        file.progress += Math.floor(Math.random() * 11) + 5;

        // Cap at 100%
        if (file.progress > 100) {
          file.progress = 100;
        }
      } else {
        clearInterval(interval);
      }
    }, 200); // Update every 200ms (adjust for faster/slower progress)
  }

  openFile(file: File): void {
    const fileURL = URL.createObjectURL(file);
    const fileExt = file.name.split('.').pop()?.toLowerCase();

    // Check if it's an image
    if (fileExt && ['png', 'jpg', 'jpeg'].includes(fileExt)) {
      // For images, open in a new tab
      window.open(fileURL, '_blank');
    }
    // Check if it's a PDF
    else if (fileExt === 'pdf') {
      // For PDFs, open in a new tab
      window.open(fileURL, '_blank');
    }
    // Check if it's Excel
    else if (fileExt && ['xlsx', 'xls'].includes(fileExt)) {
      // For Excel files, download them (can't preview in browser directly)
      const link = document.createElement('a');
      link.href = fileURL;
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(fileURL);

      this.matSnackbar.open('Excel file downloaded. Open it with Excel application.', 'Close', {
        duration: 3000,
      });
    }
    else {
      // For other file types, download
      const link = document.createElement('a');
      link.href = fileURL;
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(fileURL);
    }
  }

  getProgressColor(progress: number): string {
    if (progress < 30) {
      return 'warn'; // Red color
    } else if (progress >= 30 && progress < 70) {
      return 'accent'; // Orange/Yellow color
    } else {
      return 'primary'; // Blue color
    }
  }

  onLoadPreData() {
    this.predataService.getPreDefinedsCarrierByCriterial(Criterial.THC_limit_size_file).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.maxSizeMB = parseInt(res.body[0]?.value);
        // console.log(this.maxSizeMB)
      }
    })

    // this.predataService.getPreDefinedsByCriterial(Criterial.voucher_status).subscribe(res => {
    //   if (res.status == StatusCode.success && res.body.length > 0) {
    //     this.voucherStatusList = res.body as PreData[];
    //   }
    // })

    // this.predataService.getPreDefinedsByCriterial(Criterial.voucher_type).subscribe(res => {
    //   if (res.status == StatusCode.success && res.body.length > 0) {
    //     this.voucherTypeList = res.body as PreData[];
    //     this.voucherType = this.voucherTypeList[0];
    //   }
    // })
  }

  initForm() {
    let ckfile = new FormControl('', { validators: Validators.compose([Validators.required]) })
    this.thcDetailForm = this.formBuilder.group(
      {
        CKSNFile: ckfile,
        serviceItem: new FormControl(),
        editServiceItem: new FormControl(),
        quantity: new FormControl(1),
        amount: new FormControl(0)
      }
    )
  }

  ngAfterViewInit(): void {
    if (this.isEdit == '0') {
      this.thcRequest.datRequest = this._dateFormatPipe.formatdate(new Date(), 'dd-MMM-yyyy');
      this.userName == "" ? this.userName = this.user.lastName + " " + this.user.firstName : "";
      this.department == "" ? this.department = this.user.group.department.name : "";

      this.thcRequest.thcStatusID = Criterial.expense_status_draft;
      this.thcExpenseStatus = Criterial.status_draft;
    }
  }

  onLoadCarrier() {
    // get thc predata carrier
    this.thcpredataService.getAllThcPredataList().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(con => {
          con.thcPredataConsignee.forEach(con => {
            if (con.consigneeID == Criterial.allValue) {
              let consignee = new CustomerModel()
              consignee.ID = Criterial.allValue
              consignee.name = Criterial.all
              con.consignee = consignee
            }
          })

          con.thcPredataDepositSize.forEach(size => {
            if (size.conSizeID == Criterial.allValue) {
              let pre = new PreData()
              pre.ID = Criterial.allValue
              pre.value = Criterial.all
              size.containerSize = pre
            }
          })
        })
        this.thcPredataList = res.body;
      }
    })

    this.predataService.getPreDefinedsCarrierByCriterial(Criterial.thc_shipping_mode).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.thcShippingMode = res.body;
      }
    })
  }

  onLoadThcService() {
    this.thcSaleService.getAllThcServiceList().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.carrierThcList = res.body;

        if (this.isSelectionEdit) {
          this.filterCarrierThc = this.thcDetailForm.get("editServiceItem").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ""),
            map(name => name ? this.onFilteredCarrierThc(name) : this.carrierThcList.slice())
          )
        } else {
          this.filterCarrierThc = this.thcDetailForm.get('serviceItem').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilteredCarrierThc(name) : this.carrierThcList.slice())
          )
        }
      }
    })
  }

  onFilteredCarrierThc(val: string): ThcSaleServiceModel[] { return this.carrierThcList.filter(pre => (pre.serviceName).toLowerCase().includes(val.toLowerCase())) }

  displayFnCarrierThc(pre: ThcSaleServiceModel) { return pre ? pre.serviceName : undefined; }

  onClick_AddCarrier() {
    let carr = this.thcDetailForm.value;
    if (carr.serviceItem) {
      let carrier = new ThcRequestCarrierModel();
      carrier.serviceItem = carr.serviceItem;
      carrier.serviceItemID = carr.serviceItem.ID;
      carrier.quantity = carr.quantity;
      carrier.amount = carr.amount;
      let isExist = this.thcRequest.thcRequestcarrier.filter(crr => crr.serviceItemID == carrier.serviceItemID);

      if (isExist.length == 0) {
        this.thcRequest.thcRequestcarrier.push(carrier);
        this.matSnackbar.open("Success", "Success", {
          duration: 300,
        });

        this.thcDetailForm.get("quantity").setValue(1);
        this.thcDetailForm.get("amount").setValue(0);
        this.getTotalAmountCarrThc();

      } else {
        this.matSnackbar.open("Data is existing!", "Close");
      }

    } else {
      this.matSnackbar.open("Please select serviceItem", "Close");
    }
  }

  onClick_deleteCarrer(element: ThcRequestCarrierModel) {
    let indexArray = this.thcRequest.thcRequestcarrier.indexOf(element)
    if (this.thcRequest.thcRequestcarrier[indexArray].ID == undefined) {
      this.thcRequest.thcRequestcarrier.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      this.thcRequest.thcRequestcarrier[indexArray].isActive = 0;
      this.thcRequest.thcRequestcarrier = this.thcRequest.thcRequestcarrier.filter(res => res.isActive == 1);
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }

    this.getTotalAmountCarrThc();
    this.getGrandTotalAmount();

  }

  //Check float number
  checkCarrierTotalAmount() {
    let carr = this.thcDetailForm.value;
    this.totalAmount = 0;
    this.totalAmount = (Number(carr.quantity) * Number(carr.amount));
  }

  // change file number
  onSelectionCKSNfileChanged(event) {
    if (event.option.value) {
      let booking = event.option.value as BookingModel;
      this.getTotalAmountThc();
      this.customer = booking.customer.name;
      this.consignee = booking.consignee != null ? booking.consignee.name != null ? booking.consignee.name : "N/A" : "N/A";
      this.shipper = booking.shipperExporterSeller != null ? booking.shipperExporterSeller.name != null ? booking.shipperExporterSeller.name : "N/A" : "N/A";
      this.carrier = booking.carrier != null ? booking.carrier.company != null ? booking.carrier.company : "N/A" : "N/A";
      this.portPol = booking.pol != null ? booking.pol.port : "N/A";
      this.portPod = booking.pod != null ? booking.pod.port : "N/A";
      this.shippingMode = booking.mode != null ? booking.mode.value : "N/A";
      this.mode_type = booking.mode != null ? booking.mode.type : "";
      this.etaPOD = booking.etaPOD != null ? this._dateFormatPipe.formatdate(booking.etaPOD, 'dd-MMM-yyyy') : "N/A";
      this.etdPOL = booking.etdPOL != null ? this._dateFormatPipe.formatdate(booking.etdPOL, 'dd-MMM-yyyy') : "N/A";
      this.commodity = booking.commodity != null ? booking.commodity : "N/A";
      this.mbl = booking.mbl != null ? booking.mbl : "N/A";
      this.hbl = booking.hbl != null ? booking.hbl : "N/A";
      this.bookingNumber = booking.bookingNumber != null ? booking.bookingNumber : "N/A";
      this.thcRequest.CKSNFile = booking.CKSNFile;
      this.containerLength = booking.container.filter(con => con.isActive == 1).length;

      // check shipping mode
      this.checkShippingMode = this.shippingMode == this.land_air_export || this.shippingMode == this.air_export ? true : false;

      // loop add thcRequest container
      this.thcRequest.thcRequestcontainer = [];
      let memo = "BL#";
      let containerSize = "";
      let container = "";
      let mbl = event.option.value.mbl != null ? event.option.value.mbl + ', ' : "N/A" + ', ';

      booking.container.forEach(con => {
        // Get memo container
        let conList = booking.container.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
        if (conList.length > 1) {
          for (let i = 1; i < conList.length; i++) {
            conList[i].isActive = 0;
          }
        }

        // get containerSize with number of container
        if (conList.length >= 1) {
          containerSize += con.containerSize + "*" + conList.length + " / ";
          let tContainer = new ThcRequestCarrierModel()
          tContainer.amount = 0
          tContainer.containerSize = con.containerSize
          tContainer.quantity = conList.length
          tContainer.containerID = con.ID

          //check condition by shipping mode if export or not
          let status = []
          if (booking.mode != null) {
            status = this.thcShippingMode.filter(mode => (mode.value == booking.mode.value || mode.code == booking.mode.ID));
          }

          if (status.length == 0) {
            // Generate Deposit Container By Carrier Name(Predata)
            this.thcPredataList.forEach(thcpredata => {
              if (booking.carrier != null) {
                if (thcpredata.carrierID == booking.carrier.ID) {
                  if (booking.consignee != null) {
                    let isConsignee = thcpredata.thcPredataConsignee.filter(con => con.consigneeID == booking.consignee.ID);
                    thcpredata.thcPredataConsignee.forEach(conee => {
                      // All consignee
                      if (conee.consigneeID == Criterial.allValue) {
                        thcpredata.thcPredataDepositSize.forEach(conSize => {
                          // Compare container size and add amount
                          if (conSize.containerSize.value == con.containerSize) {
                            tContainer.amount = conSize.amount;

                            // All container size with amount
                          } else if (conSize.containerSize.value == Criterial.all) {
                            tContainer.amount = conSize.amount
                          }
                        })

                        // compare consignee not the same predata
                      } else if ((conee.consigneeID != booking.consignee.ID) && (isConsignee.length == 0)) {
                        thcpredata.thcPredataDepositSize.forEach(conSize => {
                          // Compare the same container size and add amount
                          if (conSize.containerSize.value == con.containerSize) {
                            tContainer.amount = conSize.amount;

                            // All container size with amount
                          } else if (conSize.containerSize.value == Criterial.all) {
                            tContainer.amount = conSize.amount;
                          }
                        })
                      }
                    })
                  }
                }
              }
            })
          }
          // push container to deposit
          this.thcRequest.thcRequestcontainer.push(tContainer);
        }

        container += con.containerNo.trim();
        booking.container.indexOf(con) < booking.container.length - 1 ? container += ", " : '';
      })

      let bookingNo = this.mode_type == "Export" ? this.bookingNumber + ', ' : mbl;
      this.thcRequest.memo = memo + bookingNo + containerSize.slice(0, -2);
      this.thcRequest.conNumber = container;

      // get total amount
      this.getTotalAmountThc();
      this.getTotalAmountCarrThc();
    }
  }

  getTotalAmountThc() {
    this.totalThcAmount = 0
    this.thcRequest.thcRequestcontainer.forEach(ele => {
      this.totalThcAmount = this.totalThcAmount + (Number(ele.quantity) * Number(ele.amount))
    })
    this.getGrandTotalAmount();
  }

  getTotalAmountCarrThc() {
    this.totalCarrThcAmount = 0;
    this.thcRequest.thcRequestcarrier.forEach(ele => {
      this.totalCarrThcAmount = this.totalCarrThcAmount + (Number(ele.quantity) * Number(ele.amount))
    })

    this.getGrandTotalAmount();
  }

  // Get Total amount of thc
  getGrandTotalAmount() {
    this.grandTotalAmount = 0;
    this.grandTotalAmount = this.totalThcAmount + this.totalCarrThcAmount;
  }

  rowCarrierSelectect = new ThcRequestCarrierModel()
  onEditCarrierEven(row: ThcRequestCarrierModel) {

    if (this.rowCarrierSelectect == undefined) {
      this.rowCarrierSelectect = row
    }
    this.isSelectionEdit = true;
    this.onLoadThcService();

    let status = this.onValidationCarrier(this.rowCarrierSelectect);
    if (status) {
      if (this.rowCarrierSelectect != row) {
        this.rowCarrierSelectect.editing = false
        row.editing = true
        this.rowCarrierSelectect = row
      }
      else {
        this.rowCarrierSelectect.editing = true
      }
    }
  }

  onClickCarrier(row: ThcRequestCarrierModel) {
    let status = this.onValidationCarrier(this.rowCarrierSelectect);
    if (status) {
      if (this.rowCarrierSelectect == undefined) {
        this.rowCarrierSelectect = row;
      }

      if (this.rowCarrierSelectect != undefined) {
        if (this.rowCarrierSelectect != row) {
          this.thcRequest.thcRequestcarrier.filter(el => {
            el.editing = false;
            this.rowCarrierSelectect = row;
            this.getTotalAmountCarrThc();
          })
        }
      }
    }
  }

  onCarrierEnter(row: ThcRequestCarrierModel) {
    let status = this.onValidationCarrier(row);
    if (status) {
      if (this.rowCarrierSelectect == undefined) {
        this.rowCarrierSelectect = row
      }
      this.isSelectionEdit = false;
      this.onLoadThcService();

      if (this.rowCarrierSelectect == row) {
        this.rowCarrierSelectect.editing = true
        row.editing = false
        if (row.amount == 0) {
          row.amount = 0
        }
        this.rowCarrierSelectect = row
      }
      else {
        this.rowCarrierSelectect.editing = false
      }

      this.getTotalAmountCarrThc();
    }
  }

  onValidationCarrier(row: ThcRequestCarrierModel) {
    let status = true;
    let isExist = this.thcRequest.thcRequestcarrier.filter(crr => (crr.serviceItemID == row.serviceItemID) && row.serviceItemID != null);

    if (isExist.length > 1) {
      status = false;
      this.matSnackbar.open("Data is existing!", "Invalid", {
        duration: 4000,
      });
    }

    return status;
  }

  onSelectionCarrierChanged(event, row) {
    if (event.option.value) {
      console.log(event.option.value);

      row.serviceItem = event.option.value;
      row.serviceItemID = event.option.value.ID;
    }
  }

  // =====================Thc Request Container===============
  rowSelectect = new ThcRequestCarrierModel()
  onEditEven(row: ThcRequestCarrierModel) {

    if (this.rowSelectect == undefined) {
      this.rowSelectect = row
    }

    if (this.rowSelectect != row) {
      this.rowSelectect.editing = false
      row.editing = true
      this.rowSelectect = row
    }
    else {
      this.rowSelectect.editing = true
    }

  }

  onCellClick(row) {
    if (this.rowSelectect == undefined) {
      this.rowSelectect = row
    }

    if (this.rowSelectect != undefined) {
      if (this.rowSelectect != row) {
        if (this.rowSelectect.amount == null) {
          this.rowSelectect.amount = 0;
        }

        this.thcRequest.thcRequestcontainer.filter(el => {
          el.editing = false
          this.rowSelectect = row
          this.getTotalAmountThc()
          this.getTotalAmountCarrThc()
        })
      }
    }
  }

  onEnter(row: ThcRequestCarrierModel) {
    if (this.rowSelectect == undefined) {
      this.rowSelectect = row
    }

    if (this.rowSelectect == row) {
      this.rowSelectect.editing = true
      row.editing = false
      if (row.amount == 0) {
        row.amount = 0;
      }

      if (row.amount == null) {
        row.amount = 0;
      }
      this.rowSelectect = row
    }
    else {
      this.rowSelectect.editing = false
    }

    this.getTotalAmountThc()
    this.getTotalAmountCarrThc()
    this.getGrandTotalAmount()

  }

  loadNewBooking() {
    this.filter = new CriterialFilter()
    let fromDate = new Date()
    fromDate.setDate(fromDate.getDate() - 30) // start from the last 1 months
    this.filter.fromDate = this._dateFormatPipe.formatdate(fromDate, "yyyy-MM-dd")

    let toDate = new Date()
    toDate.setDate(toDate.getDate() + 1) // to the next day
    this.filter.toDate = this._dateFormatPipe.formatdate(toDate, "yyyy-MM-dd")
    this.filter.operationID = this.user.ID
    this.filter.isViewAll = this.permission.isViewAll

    this.bookingService.getNewBooking(this.filter).subscribe(res => {
      // console.log(res.body);
      if (res.status == StatusCode.success && res.body.length > 0) {
        for (let con in res.body) {
          res.body[con].container = res.body[con].container.filter(res => res.isActive == 1)
        }

        this.cksnfileList = res.body
        this.filtercksnfile = this.thcDetailForm.get('CKSNFile').valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfiltercksnfile(name) : this.cksnfileList.slice())
        )
      }
    })
  }

  onfiltercksnfile(val: string): BookingModel[] { return this.cksnfileList.filter(tem => tem.CKSNFile.toLowerCase().includes(val.toLowerCase())) }

  displayFnCKSNfile(cksnfile: BookingModel) { return cksnfile ? cksnfile.CKSNFile : undefined; }

  onSearchfile() {
    let filter = new CriterialFilter()
    filter.isViewAll = this.permission.isViewAll
    filter.operationID = this.user.ID
    if (this.thcDetailForm.value.CKSNFile.ID == undefined) {
      filter.CKSNFile = this.thcDetailForm.value.CKSNFile
    } else {
      filter.CKSNFile = this.thcDetailForm.value.CKSNFile.CKSNFile
    }

    this.bookingService.getBookingByCKSNNoExpense(filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        let existing = this.cksnfileList.filter(ex => ex.ID == res.body[0].ID)

        if (existing.length == 0) {
          this.cksnfileList.unshift(res.body[0])

        } else {
          let indexArray = this.cksnfileList.indexOf(existing[0])
          this.cksnfileList.splice(indexArray, 1)
          this.cksnfileList.unshift(res.body[0])
        }

        this.filtercksnfile = this.thcDetailForm.get('CKSNFile').valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfiltercksnfile(name) : this.cksnfileList.slice())
        )
      }
    });

  }

  // Save THC Request
  onClickSave() {
    this.getThcStatus();
    this.getGrandTotalAmount();
    let thcexpense = new ThcRequestModuleRequest();
    let bookingID: number;
    let pre = this.thcDetailForm.value;
    let newDate = this._dateFormatPipe.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');

    pre.CKSNFile != undefined ? bookingID = pre.CKSNFile.ID : undefined;
    thcexpense.CKSNFile = pre.CKSNFile != undefined ? pre.CKSNFile.CKSNFile : '';
    thcexpense.ID = this.thcRequest.ID;

    if (!this.thcRequest.serviceID || this.thcRequest.serviceID.trim() === '') {
      this.thcRequest.serviceID = ComponentUtilities.UUID();
    }

    thcexpense.serviceID = this.thcRequest.serviceID;
    thcexpense.bookingID = bookingID;
    thcexpense.booking = this.thcRequest.booking;
    thcexpense.title = this.thcRequest.title;
    thcexpense.remark = this.thcRequest.remark;
    thcexpense.operationID = this.thcRequest.operationID;
    thcexpense.lastmodify_by = this.user.lastName + " " + this.user.firstName;
    thcexpense.modifyDate = newDate;
    thcexpense.thcStatusID = this.thcRequest.thcStatusID;
    thcexpense.thcRequestcontainer = this.thcRequest.thcRequestcontainer;
    thcexpense.thcRequestcarrier = this.thcRequest.thcRequestcarrier.filter(car => car.amount > 0);
    thcexpense.totalamount = this.grandTotalAmount;
    thcexpense.memo = this.thcRequest.memo;
    thcexpense.conNumber = this.thcRequest.conNumber;
    thcexpense.datRequest = this.thcRequest.datRequest;
    thcexpense.isLinkPaymentVoucher = this.thcRequest.isLinkPaymentVoucher;

    if (this.isEdit == '1') {
      thcexpense.isEdit = true;
    }

    if (thcexpense.thcStatusID != Criterial.expense_status_draft) {
      if (this.thcRequest.datRequest == null) {
        thcexpense.datRequest = newDate;
      }
    }

    if (thcexpense.thcStatusID == Criterial.expense_status_approved) {
      this.thcRequest.approveID = this.user.ID;
      thcexpense.approveID = this.user.ID;
      thcexpense.approveby = this.user;
      thcexpense.approveDate = newDate;
      this.approveBy = thcexpense.approveby != null ? thcexpense.approveby.lastName + " " + thcexpense.approveby.firstName : "";
      this.approvedDate = this._dateFormatPipe.formatdate(thcexpense.approveDate, 'dd-MMM-yyyy');
    }

    if (thcexpense.thcStatusID == Criterial.expense_status_completed) {
      thcexpense.completeDate = newDate;
    }

    this.thcRequest.thcRequestcontainer.forEach(con => {
      con.isActive = 1;
      thcexpense.thcRequestcarrier.push(con);
    });

    let filter = new CriterialFilter();
    filter.CKSNFile = thcexpense.CKSNFile != undefined ? thcexpense.CKSNFile.toUpperCase().trim() : undefined;
    filter.isViewAll = true;
    let numOfExist = 0;
    let existList = [];

    this.thcrequestService.getThcRequestByCKSNFile(filter).subscribe(res => {
      existList = res.body.filter(e => (e.CKSNFile == thcexpense.CKSNFile));
      if (this.isEdit == '0') {
        numOfExist = existList.length + 1;
      } else {
        numOfExist = existList.length;
      }

      thcexpense.numOfExist = numOfExist;

      // Validation
      let status = this.onValidationThcExpense(thcexpense);
      if (status) {
        swal({
          title: "Are you sure to " + this.thcExpenseStatus + "?",
          text: "You won't be able to revert this!",
          type: 'warning',
          showCancelButton: true,
          confirmButtonClass: 'btn btn-info',
          cancelButtonClass: 'btn btn-default',
          confirmButtonText: 'Yes',
          buttonsStyling: false
        }).then((result) => {
          if (result.value) {
            this.isSaving = true;
            this.thcrequestService.saveThcRequestExpense(thcexpense).subscribe(async res => {
              this.isSaving = false;
              if (res.status == StatusCode.success) {
                // Update existing records
                this.onClickUpdateNumOfExist(existList);

                //Check if there are files to upload
                const completeFiles = this.selectedFiles.filter(file => file.progress === 100);
                if (completeFiles.length > 0) {
                  await this.saveFileUpload(thcexpense.serviceID, this.pathName);
                }

                // link payment voucher
                // && thcexpense.thcStatusID == this.thcStatusCompleteID
                // if (this.thcRequest.isLinkPaymentVoucher) {
                //   this.onLinkPaymentVoucher(thcexpense.booking);
                // }

                // Show THC save success
                this.router.navigate(["/thc-request"]);
                this.matSnackbar.open(res.status, 'Close', {
                  duration: 4000,
                });

              } else {
                this.matSnackbar.open(res.body[0].toString(), res.status);
                console.log(res);
                this.isSaving = false;
              }
            },
              error => {
                console.error("Save error:", error);
                this.matSnackbar.open("Save failed", "Error", { duration: 4000 });
                this.isSaving = false;
              }
            );

          } else {
            this.isSaving = false;
          }
        }).catch(swal.noop);
      }
    });
  }

  // async onLinkPaymentVoucher(booking: BookingModel) {
  //   let newDate = this._dateFormatPipe.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
  //   let voucherStatus = this.voucherStatusList.find(status => status.ID == Criterial.voucher_status_draftID);

  //   let newVoucher = new VoucherModel();
  //   newVoucher.CKSNFile = booking.CKSNFile;
  //   newVoucher.bookingID = booking.ID;
  //   newVoucher.booking = booking;
  //   newVoucher.paymentToID = booking.carrierID;
  //   newVoucher.paymentTo = booking.carrier;
  //   newVoucher.user = this.user;
  //   newVoucher.userID = this.user.ID;
  //   newVoucher.voucherStatusID = Criterial.voucher_status_draftID;
  //   newVoucher.voucherStatus = voucherStatus;
  //   newVoucher.voucherTypeID = this.voucherType.ID;
  //   newVoucher.voucherType = this.voucherType;
  //   newVoucher.voucher_date = newDate;
  //   newVoucher.modified_at = newDate;
  //   newVoucher.modified_by = this.user.lastName.toUpperCase() + " " + this.user.firstName[0].toUpperCase() + this.user.firstName.substring(1).toLowerCase();
  //   newVoucher.isLogo = await this.isVoucherLogo(newVoucher.voucherType?.type);

  //   this.voucherService.saveVoucherRequest(newVoucher).subscribe({
  //     next: (res) => {
  //       this.isSaving = false;
  //       if (res.status == StatusCode.success) {
  //         this.matSnackbar.open("You have link with Payment Voucher", res.status, {
  //           duration: 4000,
  //         });

  //       } else {
  //         console.log(res);
  //         this.matSnackbar.open('Failed to create voucher.', 'Close', { duration: 4000 });
  //       }
  //     },
  //     error: (err) => {
  //       console.error('Error creating voucher', err);
  //       this.matSnackbar.open('Failed to create voucher.', 'Close', { duration: 4000 });
  //     }
  //   })
  // }

  // async isVoucherLogo(type: string): Promise<boolean> {
  //   return this.voucherLogoTypes.has(type);
  // }

  // saveFileUpload waits for file upload completion
  saveFileUpload(serviceID: string, pathName: string): Promise<void> {
    return new Promise(async resolve => {
      const completeFiles = this.selectedFiles.filter(file => file.progress === 100);
      const loadingSnack = this.matSnackbar.open('Uploading file... Please wait', 'Loading');
      try {
        this.fileUploadService.saveMultipleFiles(completeFiles, serviceID, pathName).subscribe({
          next: (res) => {
            console.log(res);
            if (res.status == StatusCode.success) {
              this.matSnackbar.open(
                `Successfully uploaded ${completeFiles.length} file(s)!`,
                'Success',
                { duration: 4000 }
              );

              resolve();
              loadingSnack.dismiss();
              this.isSaving = false;
            }
          },
          error: (error) => {
            console.error('Error uploading files:', error);
            this.matSnackbar.open(
              'THC Request saved, but some files failed to upload',
              'Warning',
              { duration: 4000 }
            );

            resolve();
            loadingSnack.dismiss();
            this.isSaving = false;
          }
        });

      } catch (error) {
        console.log(error);
        this.matSnackbar.open("Upload file failed!", "Close");
        resolve();
        loadingSnack.dismiss();
        this.isSaving = false;
      }
    });
  }

  onClickUpload() {
    swal({
      title: "Are you sure to upload?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then(async (result) => {
      if (result.value) {
        this.isSaving = true;
        const completeFiles = this.selectedFiles.filter(file => file.progress === 100);
        if (completeFiles.length > 0) {
          await this.saveFileUpload(this.thcRequest.serviceID, this.pathName);
          this.selectedFiles = [];
          this.onLoadData();
        }
      }
    });
  }

  // Update Thc Request Exist CKSNFile
  onClickUpdateNumOfExist(ThcList) {
    ThcList.forEach(thc => {
      let numOfExist = this.isEdit == '0' ? ThcList.length + 1 : ThcList.length;
      let ex = { 'ID': thc.ID, 'numOfExist': numOfExist };

      this.thcrequestService.updateNumOfexistThc(ex).subscribe(res => {
        // console.log(res.body);
      });
    });
  }

  onValidationThcExpense(thc: ThcRequestModuleRequest) {
    let status = true;

    if (thc.title == "") {
      status = false;
      this.matSnackbar.open("Title can't be empty!", "Close");
    }

    if (thc.CKSNFile == undefined) {
      status = false;
      this.matSnackbar.open("CKSNFile can't be empty!", "Close");
    }

    if (this.mbl == "") {
      status = false;
      this.matSnackbar.open("MBL can't be empty!", "Close");
    }

    if (this.commodity == "") {
      status = false;
      this.matSnackbar.open("Commodity can't be empty!", "Close");
    }

    if (thc.thcStatusID == Criterial.expense_status_reject) {
      if (thc.remark == "") {
        status = false;
        this.matSnackbar.open("Please add remark for reject", "Close");
      }
    }

    if (this.rowCarrierSelectect.editing) {
      status = false;
      this.matSnackbar.open("Please 'Enter' or 'Click save Carrier'", "Close");
    }

    if (this.rowSelectect.editing) {
      status = false;
      this.matSnackbar.open("Please 'Enter' or 'Click save Container'", "Close");
    }

    return status;
  }

  getThcStatus() {
    if (this.thcExpenseStatus == Criterial.status_draft) {
      this.thcRequest.thcStatusID = Criterial.expense_status_draft
    }
    else if (this.thcExpenseStatus == Criterial.status_reject) {
      this.thcRequest.thcStatusID = Criterial.expense_status_reject
    }
    else if (this.thcExpenseStatus == Criterial.status_submit) {
      this.thcRequest.thcStatusID = Criterial.expense_status_submitted
    }
    else if (this.thcExpenseStatus == Criterial.status_approve) {
      this.thcRequest.thcStatusID = Criterial.expense_status_approved
    }
    else if (this.thcExpenseStatus == Criterial.status_complete) {
      this.thcRequest.thcStatusID = Criterial.expense_status_completed
    }

    return this.thcExpenseStatus;
  }

  onClick_BtnStatus(thcStatus) {
    this.thcExpenseStatus = thcStatus;
    this.onClickSave();
  }

  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit = "1";
      this.isSaving = true;
      this.thcrequestService.getThcRequestExpenseByID(id).subscribe(res => {
        this.isSaving = false;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.thcRequest = res.body[0] as ThcRequestModuleRequest;
          // Load existing files
          if (this.thcRequest.fileUpload && this.thcRequest.fileUpload.length > 0) {
            this.existingFiles = this.thcRequest.fileUpload;
          }

          this.thcStatusID = res.body[0].thcStatusID;
          this.thcDetailForm.get('CKSNFile').setValue(this.thcRequest.booking);

          this.thcRequest.thcRequestcontainer = [];
          res.body[0].thcRequestcarrier.forEach(con => {
            if (con.serviceItemID == undefined) {
              this.thcRequest.thcRequestcontainer.push(con);
              let indexArray = res.body[0].thcRequestcarrier.indexOf(con);
              this.thcRequest.thcRequestcarrier[indexArray].isActive = 0;
            }
          })

          this.thcRequest.thcRequestcarrier = this.thcRequest.thcRequestcarrier.filter(res => res.isActive == 1);
          this.customer = this.thcRequest.booking.customer.name != null ? this.thcRequest.booking.customer.name : "N/A";
          this.consignee = this.thcRequest.booking.consignee != null ? this.thcRequest.booking.consignee.name != null ? this.thcRequest.booking.consignee.name : "N/A" : "N/A";
          this.shipper = this.thcRequest.booking.shipperExporterSeller != null ? this.thcRequest.booking.shipperExporterSeller.name != null ? this.thcRequest.booking.shipperExporterSeller.name : "N/A" : "N/A";
          this.carrier = this.thcRequest.booking.carrier ? this.thcRequest.booking.carrier.company : "N/A";
          this.commodity = this.thcRequest.booking.commodity != null ? this.thcRequest.booking.commodity : "N/A";
          this.etaPOD = this.thcRequest.booking.etaPOD != null ? this._dateFormatPipe.formatdate(this.thcRequest.booking.etaPOD, 'dd-MMM-yyyy') : "N/A";
          this.etdPOL = this.thcRequest.booking.etdPOL != null ? this._dateFormatPipe.formatdate(this.thcRequest.booking.etdPOL, 'dd-MMM-yyyy') : "N/A";
          this.portPol = this.thcRequest.booking.pol != null ? this.thcRequest.booking.pol.port : "N/A";
          this.portPod = this.thcRequest.booking.pod != null ? this.thcRequest.booking.pod.port : "N/A";
          this.shippingMode = this.thcRequest.booking.mode != null ? this.thcRequest.booking.mode.value : "N/A";
          this.mode_type = this.thcRequest.booking.mode != null ? this.thcRequest.booking.mode.type : "";
          this.mbl = this.thcRequest.booking.mbl != null ? this.thcRequest.booking.mbl : "N/A";
          this.hbl = this.thcRequest.booking.hbl != null ? this.thcRequest.booking.hbl : "N/A";
          this.bookingNumber = this.thcRequest.booking.bookingNumber != null ? this.thcRequest.booking.bookingNumber : "N/A";
          this.userName = this.thcRequest.user != null ? this.thcRequest.user.lastName + " " + this.thcRequest.user.firstName : "";
          this.approveBy = this.thcRequest.approveby != null ? this.thcRequest.approveby.lastName + " " + this.thcRequest.approveby.firstName : "";
          this.approvedDate = this._dateFormatPipe.formatdate(this.thcRequest.approveDate, 'dd-MMM-yyyy');
          this.department = this.thcRequest.user.group != null ? this.thcRequest.user.group.department.name : "";
          this.containerLength = this.thcRequest.booking.container.filter(con => con.isActive == 1).length;

          // check shipping mode
          this.checkShippingMode = this.shippingMode == this.land_air_export || this.shippingMode == this.air_export ? true : false;

          // split carrier and container with 2 difference array
          this.thcRequest.thcRequestcontainer.forEach(container => {
            if (container.containerSize != null) {
              res.body[0].booking.container.forEach(con => {
                let conList = res.body[0].booking.container.filter(cl => (cl.containerSize.toLowerCase() == container.containerSize.toLowerCase()) && con.isActive == 1);
                if (conList.length > 1) {
                  for (let i = 1; i < conList.length; i++) {
                    conList[i].isActive = 0;
                  }
                }

                // if (conList.length >= 1 && container.containerID == null) {
                //   container.quantity = conList.length
                // }
              })
            }
          })

          // loop for memo and container number
          let memo = "BL#";
          let containerSize = "";
          let container = "";
          let mbl = this.thcRequest.booking.mbl != null ? this.thcRequest.booking.mbl + ', ' : "N/A" + ', '
          res.body[0].booking.container.forEach(con => {
            // get memo thc request
            let conList = res.body[0].booking.container.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
            if (conList.length > 1) {
              for (let i = 1; i < conList.length; i++) {
                conList[i].isActive = 0;
              }
            }

            if (conList.length >= 1) {
              containerSize += con.containerSize + "*" + conList.length + " / "
            }

            container += con.containerNo.trim()
            res.body[0].booking.container.indexOf(con) < res.body[0].booking.container.length - 1 ? container += ", " : '';

          })

          let bookingNo = this.mode_type == "Export" ? this.bookingNumber + ', ' : mbl;
          this.thcRequest.memo = memo + bookingNo + containerSize;
          this.thcRequest.conNumber = container;

          // Show remark display
          // this.onShowRemark();
          this.onLoadingStatus();
          // Get total amount
          this.getTotalAmountCarrThc();
          this.getTotalAmountThc();
          this.getGrandTotalAmount();
        }
      })
    }
  }

  deleteExistingFile(file: FileUploadModel, index: number): void {
    swal({
      title: 'Are you sure?',
      text: "Do you want to delete this file?",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-danger',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes, delete it!',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.isSaving = true;
        const loadingSnack = this.matSnackbar.open(
          'Removing file... Please wait',
          'Loading',
          { duration: 0 }
        );

        // Call API
        this.fileUploadService.removeFilesByID(file.ID).subscribe({
          next: (res) => {
            // Close loading snackbar
            // loadingSnack.dismiss();

            if (res.status === StatusCode.success) {
              this.existingFiles.splice(index, 1);
              this.matSnackbar.open('File deleted successfully', 'Success', { duration: 4000 });
            } else {
              console.log(res.body);
              this.matSnackbar.open('Failed to delete file', 'Close');
            }
          },
          error: (err) => {
            // Close loading snackbar
            loadingSnack.dismiss();
            console.error(err);
            this.matSnackbar.open('An error occurred while deleting file', 'Close');
          },
          complete: () => {
            this.isSaving = false;
          }
        });
      }
    }).catch(swal.noop);
  }

  // compair status for display
  onLoadingStatus() {
    let thcStatus = this.thcRequest.thcStatus.value.toLocaleLowerCase()
    if (thcStatus == Criterial.status_draft.toLocaleLowerCase()) {
      this.thcExpenseStatus = Criterial.status_draft
    } else if (thcStatus == Criterial.status_reject.toLocaleLowerCase()) {
      this.thcExpenseStatus = Criterial.status_reject
    } else if (thcStatus == Criterial.status_submitted.toLocaleLowerCase()) {
      this.thcExpenseStatus = Criterial.status_submit
    } else if (thcStatus == Criterial.status_approved.toLocaleLowerCase()) {
      this.thcExpenseStatus = Criterial.status_approve
    } else if (thcStatus == Criterial.status_completed.toLocaleLowerCase()) {
      this.thcExpenseStatus = Criterial.status_complete
    }
  }

  // ================== print thc request ==================
  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P')) {
      event.preventDefault();
      this.onClickPrint();
    } else if (event.key === "Escape") {
      this.router.navigate(["./thc-request"]);
    }
  }

  onClickPrint() {
    this.printThcRequestService.onPrintThcRequest(this.thcRequest);
  }

  // openExistingFile(file: FileUploadModel): void {
  //   if (file.url) {
  //     window.open(file.url, '_blank');
  //   } else {
  //     this.matSnackbar.open('File URL not available', 'Close');
  //   }
  // }

  getFilesUploadByName(file: FileUploadModel) {
    this.fileUploadService.getFilesUploadByName(file.pathName, file.fileName).subscribe((blob: Blob) => {
      const url = URL.createObjectURL(blob);
      const newWindow = window.open(url);
      if (!newWindow) {
        alert('Popup blocked. Please allow popups for this site.');
        return;
      }
      newWindow.addEventListener('load', () => {
        URL.revokeObjectURL(url);
      });
    })
  }

}
