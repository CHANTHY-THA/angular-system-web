import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CSVHelper } from '../../../../utilities/csv.helper';
import { ContainerService } from '../../../../services/container/container.service';
import { data } from 'jquery';
import { StatusCode } from '../../../../utilities/StatusCode';
import { SessionManagement } from 'src/app/utilities/session_management';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-fleet-import-modal',
  templateUrl: './fleet-import-modal.component.html',
  styleUrls: ['./fleet-import-modal.component.scss']
})
export class FleetImportModalComponent implements OnInit {
  // @ViewChild('myInput')
  file: File | null = null;
  importStatus = false;
  impSuccess = 0;
  impFail = 0;
  dataSucceededRpt = [];
  dataFailedRpt = [];
  helper = new CSVHelper();
  session: SessionManagement = new SessionManagement();
  myInputVariable: ElementRef;
  importType = [
    { ID: 1, type: "Import Plate No" },
    { ID: 2, type: "Import Empty Return" }
  ]
  selected = 1;

  constructor(
    private datePip: DateFormatPipe,
    private containerService: ContainerService,
    private matSnackbar: MatSnackBar,
  ) { }

  ngOnInit(): void {
    this.reset();
  }

  onFileChange(event: any) {
    this.file = event;
  }

  reset() {
    // this.myInputVariable.nativeElement.value = "";
    this.importStatus = false;
  }

  async onImport() {
    let dataCSV = await this.helper.CSVFileReader(this.file) as Array<any>;
    let modify_date = this.datePip.formatdate(new Date(), "dd-MMM-yyyy hh:mm aa");
    let modify_by = Number(this.session.getUID());

    if (dataCSV.length > 0) {
      this.importStatus = true;
      this.impSuccess = 0;
      this.impFail = 0;
      this.dataFailedRpt = [];
      this.dataSucceededRpt = [];

      const importPromises = dataCSV.map(async container => {
        container['CONTAINER_NO'] = container.CONTAINER_NO?.trim().replace(/[?@#!$*&()]/g, '');
        container['PLATE_NO'] = container.PLATE_NO?.trim().replace(/[^a-zA-Z0-9 ]/g, '');
        container['BIZ_PARTNER'] = container.BIZ_PARTNER?.trim().replace(/[^a-zA-Z0-9 ]/g, '');
        container['DRIVER_TEL'] = container.DRIVER_TEL?.trim().replace(/[^a-zA-Z0-9 ]/g, '');
        container['MODIFY_DATE'] = modify_date;
        container['MODIFY_BY'] = modify_by;

        return new Promise<void>((resolve) => {
          try {
            let saveDataImport = {
              dataImport: container,
              type: this.selected
            }
            this.containerService.saveDataImport(saveDataImport).subscribe(result => {
              delete container['MODIFY_DATE'];
              delete container['MODIFY_BY'];
              if (result.status == StatusCode.success) {
                this.impSuccess += 1;
                dataCSV.splice(container, 1);
                this.dataSucceededRpt.push(container);
              } else {
                container.ERROR = result.body[0];
                this.impFail += 1;
                this.dataFailedRpt.push(container);
              }
              resolve();
            });

          } catch (error) {
            console.log(error);
            this.matSnackbar.open("Import failed", "Close");
            resolve();
          }
        })
      })

      Promise.all(importPromises).then(async () => {
        this.importStatus = false;
      });
    }
  }

  // Export Success Import
  exportSuccessEvent() {
    this.helper.export("Import success report", this.dataSucceededRpt);
    console.log(this.dataSucceededRpt);
  }

  // Export Fail Import
  exportEvent() {
    this.helper.export("Import failed report", this.dataFailedRpt);
    console.log(this.dataFailedRpt);
  }

}
