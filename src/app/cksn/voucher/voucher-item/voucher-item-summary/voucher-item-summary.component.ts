import { Component, OnInit } from "@angular/core";
import { PageEvent } from "@angular/material/paginator";
import { MatSnackBar } from "@angular/material/snack-bar";
import { MatTableDataSource } from "@angular/material/table";
import { Router } from "@angular/router";
import { BaseComponent } from "src/app/cksn/baseComponent";
import { UserModel } from "src/app/model/user.model";
import { Criterial } from "src/app/services/predata/criterial";
import { VoucherItemService } from "src/app/services/voucher/voucher_item.service";
import { ComponentUtilities } from "src/app/utilities/componentUtilities";
import { StatusCode } from "src/app/utilities/StatusCode";
import swal from 'sweetalert2';

@Component({
    selector: 'app-voucher-item-summary',
    templateUrl: './voucher-item-summary.component.html',
    styleUrls: ['./voucher-item-summary.component.scss']
})
export class VoucherItemSummaryComponent extends BaseComponent implements OnInit {

    displayedColumns: string[] = ['no', 'name', 'amount', 'account code', 'account name', 'createdDate', 'description', 'status', 'action'];
    dataSource = new MatTableDataSource<any>([]);
    totalRecords = 0;
    pageSize = 30;
    pageSizeOptions = [30, 50, 100];
    loading = false;
    criterial: string = '';
    isFocused: boolean = false;
    user: UserModel;
    permission: any;

    constructor(
        public router: Router,
        private readonly matSnackbar: MatSnackBar,
        private readonly voucherItemService: VoucherItemService
    ) {
        super(router);
    }

    ngOnInit(): void {
        this.user = this.session.getLoginSession() as UserModel;
        this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.voucherItemPageID);

        if (this.permission?.isView) {
            this.onLoadData();
        } else {
            ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
        }
    }


    onLoadData() {
        this.loading = true;

        this.voucherItemService.getServiceItemList()
            .subscribe((res) => {
                if (res.status == StatusCode.success) {
                    this.dataSource.data = res.body;
                    this.totalRecords = res.body.length;
                } else {
                    this.dataSource.data = [];
                }
                this.loading = false;
            }, () => {
                this.loading = false;
                this.matSnackbar.open("Error loading data", "Close", { duration: 3000 });
            });
    }


    onClick_new() {
        this.router.navigate(['payment-voucher-item-form']);
    }

    onClick_edit(id: number) {
        this.router.navigate(['payment-voucher-item-form', id]);
    }

    onClick_remove(element: any) {
        swal({
            title: "Are you sure to remove?",
            html: "You won't be able to revert this!",
            type: 'warning',
            showCancelButton: true,
            confirmButtonClass: 'btn btn-info',
            cancelButtonClass: 'btn btn-default',
            confirmButtonText: 'Yes',
            buttonsStyling: false
        }).then((result) => {
            if (result.value) {
                this.loading = true;

                this.voucherItemService.deleteServiceItemByID(element.ID).subscribe(
                    res => {
                        this.loading = false;
                        if (res.status == StatusCode.success) {
                            this.matSnackbar.open("Voucher Item Removed Successfully", "Close", { duration: 4000 });
                            this.onLoadData();
                        } else {
                            this.matSnackbar.open("Voucher Item Removed Fail", "Close", { duration: 4000 });
                        }
                    },
                    () => {
                        this.loading = false;
                        this.matSnackbar.open("Error removing item", "Close", { duration: 3000 });
                    }
                );
            }
        });
    }

    onClick_Search() {
        if (!this.criterial || this.criterial.trim() === "") {
            this.onLoadData();
            return;
        }

        this.loading = true;
        const searchText = this.criterial.trim();

        this.voucherItemService.searchServiceItemByName(searchText).subscribe(
            (res) => {
                if (res.status === StatusCode.success) {
                    this.dataSource.data = res.body;
                    this.totalRecords = res.body.length;

                    if (res.body.length === 0) {
                        this.matSnackbar.open("No matching records found", "Close", { duration: 3000 });
                    }
                } else {
                    this.dataSource.data = [];
                }
                this.loading = false;
            },
            () => {
                this.loading = false;
                this.matSnackbar.open("Error connecting to search service", "Close", { duration: 3000 });
            }
        );
    }

    clearSearch() {
        this.criterial = '';
        this.dataSource.filter = '';
        this.onLoadData();
    }

    onTable_filter(value: string) {
        const filterValue = value.trim().toLowerCase();
        this.dataSource.filter = filterValue;
        if (this.dataSource.filteredData.length === 0 && filterValue.length > 2) {
            this.onClick_Search();
        }
    }

    handlePageEvent(event: PageEvent) {
        this.pageSize = event.pageSize;
    }


}