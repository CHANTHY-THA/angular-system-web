import { SessionManagement } from '../utilities/session_management';
import { Permission } from '../model/permission.model';
import { Router } from '@angular/router';
import { UserModel } from '../model/user.model';

export class BaseComponent {
  public session: SessionManagement = new SessionManagement();
  public permission: Permission;
  public isModify: boolean = false;
  public date_format_dd_mm_yy = "dd-MM-yy";
  public user: UserModel;

  constructor(public router: Router) {
    //    console.log("fire in base class")
    this.validateCache()
  }

  checkModifyPermission() {
    if (this.permission != undefined) {
      if (this.permission.isAdd == true) {
        this.isModify = true
      }
      else if (this.permission.isUpdate) {
        this.isModify = true
      }

    }
  }

  validateCache() {
    //   setTimeout(()=>{
    //       if(!this.session.getLoginSession()){
    //            this.router.navigate(["pages/login"])
    //       }
    //  },1000);

  }

  // isValidRefreshToken(){

  //     try {
  //      let  session = new SessionManagement()
  //      let decode = new JWTHelper(session.getRefreshToken()).decode()

  //      var currentTimeStamp = Date.parse(new Date().toLocaleString())/1000;
  //      // if current date  > token date
  //        if(currentTimeStamp>=decode.exp){
  //             return false;
  //        }
  //        else{
  //          return true;
  //        }
  //     } catch (error) {
  //       return false;
  //     }

  // }

  numberOnly(event): boolean {
    const charCode = (event.which) ? event.which : event.keyCode;
    if (charCode > 31 && (charCode < 46 || charCode > 57)) {
      return false;
    }
    return true;

  }

}