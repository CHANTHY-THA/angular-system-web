import { Component, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, ActivatedRoute } from '@angular/router';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { UserModel } from 'src/app/model/user.model';
import { CostServiceItem } from 'src/app/services/cost_service/cost_service.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { BaseComponent } from '../../../baseComponent';
import { MatDialog } from '@angular/material/dialog';
import { CostServiceItemModel } from 'src/app/model/cost_service_item.model';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { AskForConfirmationDialogComponent } from '../../../ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-cost-service-form',
  templateUrl: './cost-service-form.component.html',
  styleUrls: ['./cost-service-form.component.scss']
})
export class CostServiceFormComponent extends BaseComponent implements OnInit {
  loading = false;
  filter: CriterialFilter;
  user: UserModel;
  permission: any;
  costListService: CostServiceItemModel;
  editingIndex: number = -1;
  editingRowData: CostServiceItemModel = null;

  dataRows: CostServiceItemModel[] = [];
  newRow: CostServiceItemModel = new CostServiceItemModel();

  constructor(
    public router: Router,
    private matSnackbar: MatSnackBar,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private costService: CostServiceItem
  ) {
    super(router);
  }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission
      .filter(res => res.pageID == Criterial.dashboardID)[0];

    const ID = Number(this.route.snapshot.paramMap.get('ID'));

    if (this.permission && this.permission.isView) {
      if (ID && ID > 0) {
        this.onLoadData(ID);
      }
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  onLoadData(ID: number) {
    this.loading = true;

    this.costService.getCostServiceItemByID(ID).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.costListService = res.body[0];
        this.dataRows = [this.costListService];
        console.log("API get Data by ID:", this.costListService);
      }
      this.loading = false;
    }, error => {
      this.loading = false;
      this.matSnackbar.open("Error loading data", "Close", { duration: 3000 });
    });
  }

  addRow() {
    if (!this.newRow.serviceKhmer || !this.newRow.serviceEnglish) {
      this.matSnackbar.open("Please fill in required fields", "Close", { duration: 3000 });
      return;
    }

    const rowCopy: CostServiceItemModel = {
      ID: 0,
      serviceKhmer: this.newRow.serviceKhmer,
      serviceEnglish: this.newRow.serviceEnglish,
      price: this.newRow.price || 0,
      remark: this.newRow.remark || '',
      createdDate: new Date(),
      isActive: true
    };

    this.dataRows.push(rowCopy);
    this.newRow = new CostServiceItemModel();

    this.matSnackbar.open("Row added. Click 'Save' to persist changes.", "Close", {
      duration: 2000
    });
  }

  editRow(index: number) {
    // Save a copy of the original data in case user cancels
    this.editingRowData = { ...this.dataRows[index] };
    this.editingIndex = index;

    this.matSnackbar.open("Edit mode enabled. Click 'Save' or 'Cancel'", "Close", {
      duration: 2000
    });
  }

  saveEdit(index: number) {
    const row = this.dataRows[index];

    if (!row.serviceKhmer || !row.serviceEnglish) {
      this.matSnackbar.open("Please fill in required fields", "Close", { duration: 3000 });
      return;
    }

    this.editingIndex = -1;
    this.editingRowData = null;

    this.matSnackbar.open("Changes saved. Click 'Save All' to persist to database.", "Close", {
      duration: 2000
    });
  }

  cancelEdit(index: number) {
    // Restore the original data
    if (this.editingRowData) {
      this.dataRows[index] = { ...this.editingRowData };
    }

    this.editingIndex = -1;
    this.editingRowData = null;

    this.matSnackbar.open("Edit cancelled", "Close", {
      duration: 2000
    });
  }

  isEditing(index: number): boolean {
    return this.editingIndex === index;
  }

  removeRow(index: number) {
    const dialogRef = this.dialog.open(AskForConfirmationDialogComponent, {
      width: "400px",
      data: {
        message: "Are you sure you want to remove this row?",
        title: "Remove Row",
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result == 1) {
        this.dataRows.splice(index, 1);

        // Reset editing state if we're removing the row being edited
        if (this.editingIndex === index) {
          this.editingIndex = -1;
          this.editingRowData = null;
        }

        this.matSnackbar.open("Row removed. Click 'Save All' to persist changes.", "Close", {
          duration: 2000
        });
      }
    });
  }

  onClick_Save() {
    if (this.dataRows.length === 0) {
      this.matSnackbar.open("No data to save", "Close", { duration: 3000 });
      return;
    }

    // Check if still in edit mode
    if (this.editingIndex >= 0) {
      this.matSnackbar.open("Please save or cancel your current edit first", "Warning", {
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
          const itemToSave: CostServiceItemModel = {
            ID: row.ID || 0,
            serviceKhmer: row.serviceKhmer,
            serviceEnglish: row.serviceEnglish,
            price: row.price || 0,
            remark: row.remark || '',
            createdDate: row.createdDate || new Date(),
            isActive: row.isActive !== undefined ? row.isActive : true
          };

          console.log("Saving item:", itemToSave);
          return this.costService.createdCostServiceItem(itemToSave);
        });

        forkJoin(saveRequests).subscribe(
          responses => {
            console.log("All save responses:", responses);
            this.loading = false;

            const allSuccess = responses.every(res => res.status === StatusCode.success);

            if (allSuccess) {
              this.matSnackbar.open("All changes saved successfully", "Close", {
                duration: 3000
              });
              this.router.navigate(['/cost-service']);
            } else {
              this.matSnackbar.open("Some items failed to save", "Error", {
                duration: 3000
              });
            }
          },
          error => {
            console.error("Save error:", error);
            this.loading = false;
            this.matSnackbar.open("Error saving data", "Error", {
              duration: 3000
            });
          }
        );
      }
    });
  }

  OnClick_Cancel() {
    this.router.navigate(['/cost-service']);
  }
}