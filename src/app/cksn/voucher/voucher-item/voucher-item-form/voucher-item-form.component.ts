import { Component, OnInit } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { MatSnackBar } from "@angular/material/snack-bar";
import { ActivatedRoute, Router } from "@angular/router";
import { forkJoin, Observable } from "rxjs";
import { AskForConfirmationDialogComponent } from "src/app/cksn/ask-for-confirmation-dialog/ask-for-confirmation-dialog.component";
import { BaseComponent } from "src/app/cksn/baseComponent";
import { CoaModel } from "src/app/model/coa.model";
import { UserModel } from "src/app/model/user.model";
import { VoucherItemModel } from "src/app/model/voucher_item.model";
import { CoaService } from "src/app/services/coa/cos.service";
import { Criterial } from "src/app/services/predata/criterial";
import { VoucherItemService } from "src/app/services/voucher/voucher_item.service";
import { ComponentUtilities } from "src/app/utilities/componentUtilities";
import { StatusCode } from "src/app/utilities/StatusCode";
import { MatAutocompleteSelectedEvent } from "@angular/material/autocomplete";

@Component({
    selector: 'app-voucher-item-form',
    templateUrl: './voucher-item-form.component.html',
    styleUrls: ['./voucher-item-form.component.scss']
})
export class VoucherItemFormComponent extends BaseComponent implements OnInit {

    loading = false;
    user: UserModel;
    permission: any;
    editingIndex: number = -1;
    editingRowData: VoucherItemModel | null = null;

    dataRows: VoucherItemModel[] = [];
    newRow: VoucherItemModel = new VoucherItemModel();

    AccountCodeList: CoaModel[] = [];
    filteredCoa: Observable<CoaModel[]>;
    filteredCoaEdit: { [key: number]: Observable<CoaModel[]> } = {};

    // For new row autocomplete input
    newRowCoaInput: CoaModel | string = '';

    constructor(
        public router: Router,
        private readonly matSnackbar: MatSnackBar,
        private readonly route: ActivatedRoute,
        private readonly dialog: MatDialog,
        private readonly voucherItemService: VoucherItemService,
        private readonly coaService: CoaService
    ) {
        super(router);
    }

    ngOnInit(): void {
        this.user = this.session.getLoginSession() as UserModel;
        this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.voucherItemPageID);

        const ID = Number(this.route.snapshot.paramMap.get('id'));

        if (this.permission && this.permission.isView) {
            this.onLoadData(ID);
            this.onLoadCoa();
        } else {
            ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
        }
    }

    onLoadData(ID: number) {
        this.loading = true;

        this.voucherItemService.getServiceItemByID(ID).subscribe(
            res => {
                if (res.status === StatusCode.success && res.body) {
                    this.dataRows = res.body.filter(Boolean);
                }
                this.loading = false;
            },
            error => {
                this.loading = false;
                this.matSnackbar.open("Error loading data", "Close", { duration: 3000 });
            }
        );
    }

    onLoadCoa() {
        this.coaService.getAllCoas().subscribe(res => {
            if (res.status == StatusCode.success && res.body.length > 0) {
                this.AccountCodeList = res.body;
                this.setupNewRowCoaFilter();
            }
        });
    }

    setupNewRowCoaFilter() {
        this.filteredCoa = new Observable<CoaModel[]>(observer => {
            const searchValue = typeof this.newRowCoaInput === 'string'
                ? this.newRowCoaInput
                : this.newRowCoaInput?.Coa_code || '';
            observer.next(this.filterCoaByInput(searchValue));
        });
    }

    onNewRowCoaInputChange(value: string) {
        this.newRowCoaInput = value;
        this.filteredCoa = new Observable<CoaModel[]>(observer => {
            observer.next(this.filterCoaByInput(value));
        });
    }

    onEditRowCoaInputChange(value: string, index: number) {
        this.filteredCoaEdit[index] = new Observable<CoaModel[]>(observer => {
            observer.next(this.filterCoaByInput(value));
        });
    }

    filterCoaByInput(value: string): CoaModel[] {
        if (!value || value.trim() === '') {
            return this.AccountCodeList.slice();
        }
        const filterValue = value.toLowerCase();
        return this.AccountCodeList.filter(coa =>
            coa.Coa_code.toLowerCase().includes(filterValue)
        );
    }

    displayFnCoa(coa: CoaModel): string {
        return coa ? coa.Coa_code : '';
    }

    onSelectionAccCodeChanged(event: MatAutocompleteSelectedEvent) {
        if (event.option.value) {
            const selectedCoa = event.option.value as CoaModel;
            this.newRow.coaID = selectedCoa.ID;
            this.newRow.coa = selectedCoa;
            this.newRowCoaInput = selectedCoa;
        }
    }

    onSelectionEditAccCode(event: MatAutocompleteSelectedEvent, index: number) {
        if (event.option.value) {
            const selectedCoa = event.option.value as CoaModel;
            this.dataRows[index].coaID = selectedCoa.ID;
            this.dataRows[index].coa = selectedCoa;
        }
    }

    addRow() {
        if (!this.newRow.name) {
            this.matSnackbar.open("Please fill in required fields", "Close", { duration: 3000 });
            return;
        }

        if (this.isDuplicateName(this.newRow.name)) {
            this.matSnackbar.open("Item name already exists", "Close", { duration: 3000 });
            return;
        }

        const rowCopy: VoucherItemModel = {
            ID: 0,
            name: this.newRow.name.trim(),
            coaID: this.newRow.coaID || null,
            coa: this.newRow.coa || null,
            amount: this.newRow.amount || 0,
            description: this.newRow.description || '',
            date: new Date(),
            isActive: true
        };

        this.dataRows.push(rowCopy);
        this.newRow = new VoucherItemModel();
        this.newRowCoaInput = '';
        this.setupNewRowCoaFilter();

    }

    editRow(index: number) {
        if (this.editingIndex >= 0 && this.editingIndex !== index) {
            this.matSnackbar.open("Please save or cancel the current edit first", "Close", {
                duration: 2000
            });
            return;
        }

        this.editingRowData = { ...this.dataRows[index] };
        this.editingIndex = index;

        // Setup filtered options for this row
        const currentCoa = this.dataRows[index].coa;
        const initialValue = currentCoa ? currentCoa.Coa_code : '';
        this.onEditRowCoaInputChange(initialValue, index);

    }

    saveEdit(index: number) {
        const row = this.dataRows[index];

        if (!row.name) {
            this.matSnackbar.open("Please fill in required fields", "Close", { duration: 3000 });
            return;
        }

        if (this.isDuplicateName(row.name, index)) {
            this.matSnackbar.open("Item name already exists", "Close", { duration: 3000 });
            return;
        }

        row.name = row.name.trim();

        this.editingIndex = -1;
        this.editingRowData = null;
        delete this.filteredCoaEdit[index];

        this.matSnackbar.open("Changes saved. Click 'Save All' to persist to database.", "Close", {
            duration: 2000
        });
    }


    cancelEdit(index: number) {
        if (this.editingRowData) {
            this.dataRows[index] = { ...this.editingRowData };
        }

        this.editingIndex = -1;
        this.editingRowData = null;
        delete this.filteredCoaEdit[index];

        this.matSnackbar.open("Edit cancelled", "Close", {
            duration: 2000
        });
    }

    isEditing(index: number): boolean {
        return this.editingIndex === index;
    }

    removeRow(index: number) {
        const row = this.dataRows[index];

        if (!row.ID || row.ID === 0) {
            this.dataRows.splice(index, 1);

            if (this.editingIndex === index) {
                this.editingIndex = -1;
                this.editingRowData = null;
            }

            this.matSnackbar.open("Row removed", "Close", {
                duration: 2000
            });
            return;
        }

        const dialogRef = this.dialog.open(AskForConfirmationDialogComponent, {
            width: "400px",
            data: {
                message: "Are you sure you want to remove this item?",
                title: "Remove Item",
            },
        });

        dialogRef.afterClosed().subscribe((result) => {
            if (result == 1) {
                this.loading = true;

                this.voucherItemService.deleteServiceItemByID(row.ID).subscribe(
                    res => {
                        this.loading = false;

                        if (res.status === StatusCode.success) {
                            this.dataRows.splice(index, 1);

                            if (this.editingIndex === index) {
                                this.editingIndex = -1;
                                this.editingRowData = null;
                            }

                            this.matSnackbar.open("Item removed successfully", "Close", {
                                duration: 3000
                            });
                        } else {
                            this.matSnackbar.open("Failed to remove item", "Close", {
                                duration: 3000
                            });
                        }
                    },
                    error => {
                        this.loading = false;
                        this.matSnackbar.open("Error removing item", "Close", {
                            duration: 3000
                        });
                    }
                );
            }
        });
    }

    onClick_Save() {
        // Validation checks
        if (this.dataRows.length === 0) {
            this.matSnackbar.open("No data to save", "Close", { duration: 3000 });
            return;
        }

        if (this.editingIndex >= 0) {
            this.matSnackbar.open("Please save or cancel your current edit first", "Close", {
                duration: 3000
            });
            return;
        }

        // Check for duplicates across all rows
        const names = this.dataRows.map(r => this.normalizeName(r.name));
        const hasDuplicate = new Set(names).size !== names.length;

        if (hasDuplicate) {
            this.matSnackbar.open("Duplicate item names found. Please fix them first.", "Close", {
                duration: 3000
            });
            return;
        }

        const dialogRef = this.dialog.open(AskForConfirmationDialogComponent, {
            width: "400px",
            data: {
                message: "Are you sure you want to save all changes?",
                title: "Save All",
            },
        });

        dialogRef.afterClosed().subscribe((result) => {
            if (result == 1) {
                this.loading = true;

                const saveRequests = this.dataRows.map(row => {
                    const itemToSave: VoucherItemModel = {
                        ID: row.ID || 0,
                        coaID: row.coaID || null,
                        name: row.name.trim(),
                        amount: row.amount || 0,
                        description: row.description || '',
                        date: row.date || new Date(),
                        isActive: row.isActive !== undefined ? row.isActive : true
                    };

                    if (row.ID && row.ID > 0) {
                        return this.voucherItemService.updateServiceItem(itemToSave);
                    } else {
                        return this.voucherItemService.createServiceItem(itemToSave);
                    }
                });

                forkJoin(saveRequests).subscribe(
                    responses => {
                        this.loading = false;

                        // Check if all requests succeeded
                        const allSuccess = responses.every(res => res.status === StatusCode.success);

                        if (allSuccess) {
                            this.matSnackbar.open("All changes saved successfully", "Close", {
                                duration: 3000
                            });
                            this.router.navigate(['/payment-voucher-item']);
                        } else {
                            // Collect all error messages preserving original row indices
                            const errors = responses.reduce<string[]>((acc, res, idx) => {
                                if (res.status !== StatusCode.success) {
                                    const itemName = this.dataRows[idx]?.name || 'Unknown';
                                    acc.push(`${itemName}: ${res.body?.[0] || 'Unknown error'}`);
                                }
                                return acc;
                            }, []);

                            this.matSnackbar.open(
                                `Failed to save some items: ${errors.join('; ')}`,
                                "Close",
                                { duration: 5000 }
                            );
                        }
                    },
                    error => {
                        this.loading = false;
                        this.matSnackbar.open("Error saving data", "Close", {
                            duration: 3000
                        });
                    }
                );
            }
        });
    }

    OnClick_Cancel() {
        this.router.navigate(['/payment-voucher-item']);
    }


    private normalizeName(name: string): string {
        return name
            ?.trim()
            .replace(/\s+/g, ' ')
            .toLowerCase();
    }

    private isDuplicateName(name: string, excludeIndex: number | null = null): boolean {
        const normalizedNewName = this.normalizeName(name);

        return this.dataRows.some((row, index) => {
            if (excludeIndex !== null && index === excludeIndex) {
                return false; // ignore current editing row
            }
            return this.normalizeName(row.name) === normalizedNewName;
        });
    }

}