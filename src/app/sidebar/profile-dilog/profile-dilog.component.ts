import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-profile-dilog',
  templateUrl: './profile-dilog.component.html',
  styleUrls: ['./profile-dilog.component.css']
})
export class ProfileDilogComponent implements OnInit {

  profile: any;
  url = "";
  userName = "";

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: ProfileDilogComponent,
    public dialogRef: MatDialogRef<ProfileDilogComponent>,
    private matSnackbar: MatSnackBar,

  ) {
    this.profile = data
    this.url = data.url
    this.userName = this.profile.lastName + " " + this.profile.firstName
  }

  ngOnInit(): void {
    console.log(this.profile);
    
  }

  onSelectImage(e) {
    if (e.target.files) {
      var reader = new FileReader();
      reader.readAsDataURL(e.target.files[0]);
      reader.onload = (event: any) => {
        this.url = event.target.result;
      }
    }
  }

  onClick_No() {
    this.dialogRef.close(0);
  }

  onClick_Save() {

    // this.predataService.addPreData(this.dataSourcePredata.data).subscribe(res => {
    //   if (res.status == StatusCode.success) {
    this.matSnackbar.open('Saved', "Success", {
      duration: 3000,
    });
    this.dialogRef.close(1);
    //   }
    //   else {
    //     this.matSnackbar.open(res.body[0].toString(), res.status, {
    //       duration: 2000,
    //     });
    //   }
    // })

  }

}
