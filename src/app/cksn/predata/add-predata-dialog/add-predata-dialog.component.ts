import { Component, OnInit, EventEmitter, ViewChild, Inject } from '@angular/core';
import { PredataService } from '../../../services/predata/predata.service';
import { StatusCode } from '../../../utilities/StatusCode';
import { PreData } from '../../../model/pre.data';
import { UntypedFormControl } from '@angular/forms';
import { Observable } from 'rxjs';
import { map, startWith } from 'rxjs/operators';
import { MatTableDataSource } from '@angular/material/table';
import { MatTable } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ComponentUtilities } from '../../../utilities/componentUtilities';
import { SessionManagement } from '../../../utilities/session_management';
import { Permission } from '../../../model/permission.model';
import { UserModel } from '../../../model/user.model';
import { Criterial } from '../../../services/predata/criterial';

@Component({
  selector: 'app-add-predata-dialog',
  templateUrl: './add-predata-dialog.component.html',
  styleUrls: ['./add-predata-dialog.component.scss']
})
export class AddPredataDialogComponent implements OnInit {
  displayedColumns: String[] = ["No", "Value", "ValueKh", "Type", "Status", "Action"]
  public dataSourcePredata: MatTableDataSource<PreData> = new MatTableDataSource()
  @ViewChild('tblPredata', { static: false }) tblPredata: MatTable<any>
  criterial: string;
  // onAddPredata = new EventEmitter();
  criterialSelected: PreData;
  criterialAuoComplete = new UntypedFormControl();
  criterialList: PreData[] = [];
  filteredCriterial: Observable<PreData[]>;

  session: SessionManagement = new SessionManagement();
  permission: Permission;
  isAll = false;
  isEdit = '0';

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: PreData,
    public dialogRef: MatDialogRef<AddPredataDialogComponent>,
    private matSnackbar: MatSnackBar,
    private predataService: PredataService) {
    this.criterialSelected = data ? data : undefined
    this.criterial = this.criterialSelected.criterial
  }

  change(event) {
    this.criterialSelected.status = event.checked == true ? 1 : 0;
  }

  ngOnInit() {
    this.criterial = this.criterialSelected.criterial;
    this.onLoadPredataByCriterial(this.criterialSelected.criterial);
    this.criterial.trim().toLocaleLowerCase() == "all" ? this.isAll = true : false;
    let user = this.session.getLoginSession() as UserModel
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.predataPageID)[0];
    if (this.permission && this.permission.isView == false) {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  onClick_Edit(predata: PreData) {
    this.criterialSelected = predata
    this.criterial = predata.criterial
    this.isEdit = '1'
  }

  onClick_Add() {
    if (this.criterialSelected) {
      //id is not undefined
      // if (this.criterialSelected.ID) {
      //   let predataEdit = this.dataSourcePredata.data.find(item => item.ID == this.criterialSelected.ID)
      //   if (predataEdit) {
      //     predataEdit.status = this.criterialSelected.status
      //     predataEdit.value = this.criterialSelected.value
      //     predataEdit.description = this.criterialSelected.description
      //   }
      //   this.criterialSelected = new PreData()
      // }

      let pre = this.criterialSelected;      
      //id is undefined then check record in exist table
      if (this.criterialSelected.ID == undefined) {
        let predataEdit: any;
        if (this.criterialSelected.isNew) {
          predataEdit = this.dataSourcePredata.data.find(item => item.criterial == this.criterialSelected.criterial);
        } else {
          predataEdit = this.dataSourcePredata.data.find(item => item.value == this.criterialSelected.value);
        }

        // record is not exist then added otherwise edit
        if (!predataEdit) {
          // this.criterialSelected.criterial = this.criterial
          this.dataSourcePredata.data.unshift(this.criterialSelected);
          this.tblPredata.renderRows();
          this.criterialSelected = new PreData();
          this.criterialSelected.criterial = pre.criterial;
          this.criterialSelected.description = pre.description;
          this.isEdit = '0';
          this.matSnackbar.open("Success", "success", {
            duration: 4000,
          });

        } else if (this.isEdit == '1') {
          predataEdit.status = this.criterialSelected.status;
          predataEdit.value = this.criterialSelected.value;
          predataEdit.description = this.criterialSelected.description;
          this.criterialSelected = new PreData();
          this.criterialSelected.criterial = pre.criterial;
          this.criterialSelected.description = pre.description;

        } else {
          this.matSnackbar.open("Data is Existing", "Invalid", {
            duration: 4000,
          });
        }

      } else {
        this.criterialSelected = new PreData();
        this.criterialSelected.criterial = pre.criterial;
        this.criterialSelected.description = pre.description;
        this.matSnackbar.open("Success", "success", {
          duration: 4000,
        });
      }
    }
  }

  // click save pre data
  onClick_Save() {
    this.predataService.addPreData(this.dataSourcePredata.data).subscribe(res => {
      if (res.status == StatusCode.success) {
        this.matSnackbar.open(res.status, res.status, {
          duration: 2000,
        });
        this.dialogRef.close();

      } else {
        this.matSnackbar.open(res.body[0].toString(), res.status, {
          duration: 3000,
        });
      }
    })
  }

  onClick_No() {
    this.dialogRef.close();
  }

  onLoadPredataByCriterial(criterialSelected) {
    this.predataService.getListPredatas(criterialSelected, 0, 1000).subscribe(res => {
      // console.log(res)
      if (res.status == StatusCode.success) {
        this.dataSourcePredata.data = res.body
      }
    })
  }

  applyFilter(filterValue: string) {
    //  this.dataSourcePredata.filter = filterValue.trim().toLowerCase();
  }

  displayCriterial(value: PreData): string | undefined {
    return value ? value.criterial : undefined;
  }

  private filterCriterial(name: any): PreData[] {
    if (name && name.criterial != undefined) {
      const filterValue = name.criterial.toLowerCase();
      return this.criterialList.filter(option => option.criterial.toLowerCase().indexOf(filterValue) === 0);
    }
  }

  onCriterialValueChanged() {
    this.filteredCriterial = this.criterialAuoComplete.valueChanges
      .pipe(
        startWith(''),
        map(value => typeof value === 'string' ? value : value),
        map(name => name ? this.filterCriterial(name) : this.criterialList.slice())
      );
  }

  getSelectedCriterial(val) {
    if (val && val.criterial != undefined) {
      this.criterialSelected = val.criterial
    }
  }

}
