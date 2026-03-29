import { filter } from 'rxjs/operators';
import { Injectable } from '@angular/core';
import { UserModel } from '../../model/user.model';
import { ResponseBody } from '../../utilities/responsebody';
import { Api } from '../../utilities/api';
import { HttpClient } from '@angular/common/http';
import { BaseService } from '../base.service';
import { SessionManagement } from '../../utilities/session_management';
import { Router } from '@angular/router';
import { JWTHelper } from '../../utilities/jwt';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';

@Injectable({
  providedIn: 'root'
})
export class UserService extends BaseService {

  constructor(
    private http: HttpClient,
    router: Router,
    jwtService: JWTHelper,
  ) { super(router, jwtService); }

  addUser(user: UserModel) {
    return this.http.post<ResponseBody<any>>(Api.addUser, user)
  }

  updateUser(user: UserModel) {
    return this.http.post<ResponseBody<any>>(Api.updateUser, user)
  }

  // return token , refresh token , expire of token
  login(user: UserModel) {
    let session = new SessionManagement();
    session.removeAcToken();
    // session.removeRefreshToken();
    const options = {
      headers: this.getHeader()
    };

    let json = {
      "username": user.userName,
      "password": user.password
    }
    // console.log("JSON log"+user.password)
    return this.http.post<any>
      (Api.Login,
        json,
        options
      )
  }

  /**
   * method : findUserByID
   * @param ID 
   */
  findUserByID(ID: any) {
    // let session = new SessionManagement();
    // session.getUID()
    let json = { ID: ID }
    return this.http.post<ResponseBody<UserModel>>(Api.findUserByID, json)
  }

  /**
   * 
   * @param ID 
   * @method remove
   */
  removeUserByID(ID: any) {
    // let session = new SessionManagement();
    // session.getUID()
    let json = { ID: ID }
    return this.http.post<ResponseBody<any>>(Api.removeUserByID, json)
  }

  /**
   * method : getUserByGroups
   * @param groupID 
   */
  getUserByGroups(groupID: any) {
    // let session = new SessionManagement();
    // session.getUID()
    let json = { groupID: groupID }
    return this.http.post<ResponseBody<UserModel>>(Api.getUserByGroups, json)
  }

  /**
   * method : getListUserByPosition
   * @param positionID 
   */
  // getListUserByPosition(positionID: any) {
  //   // let session = new SessionManagement();
  //   // session.getUID()
  //   let json = { positionID: positionID }
  //   return this.http.post<ResponseBody<UserModel>>(Api.getListUserByPosition, json)
  // }

  getListUsers(filter: CriterialFilter) {
    return this.http.post<ResponseBody<UserModel>>(Api.getListUsers, filter)
  }

  /**
   * 
   */
  getListUserOperation(operationID: any, permission: any) {
    let json = { "operationID": operationID, "permission": permission }
    return this.http.post<ResponseBody<UserModel>>(Api.getListUserOperation, json)
  }

  getAllListUser() {
    return this.http.post<ResponseBody<UserModel>>(Api.getAllListUser, {})
  }


  getCountUsers() {
    return this.http.post<ResponseBody<any>>(Api.getCountUsers, {})
  }

  getUserByName(userName) {
    let json = { "userName": userName }
    return this.http.post<ResponseBody<any>>(Api.getUserByName, json)
  }

  getListOperationBooking(filter) {
    return this.http.post<ResponseBody<any>>(Api.getListOperationBooking, filter)
  }

  getListOperationExpense(filter) {
    return this.http.post<ResponseBody<any>>(Api.getListOperationExpense, filter)
  }

  getListOperationThcRequest(filter) {
    return this.http.post<ResponseBody<any>>(Api.getListOperationThcRequest, filter)
  }

  getListOperationBilling(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getListOperationBilling, filter)
  }

  getListUserDutyTax(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getListUserDutyTax, filter)
  }

  getListUserPaymentVoucher(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getListUserPaymentVoucher, filter)
  }

  getListUserContainerCost(filter: CriterialFilter) {
    return this.http.post<ResponseBody<any>>(Api.getListUserContainerCost, filter)
  }

  // change user password
  updatePassword(user) {
    return this.http.post<ResponseBody<any>>(Api.updatePassword, user)
  }

  // reset user password
  resetPassword(user: any) {
    return this.http.post<ResponseBody<any>>(Api.resetPassword, user)
  }

  changePassword(user: any) {
    return this.http.post<ResponseBody<any>>(Api.changePassword, user)
  }

  // getAccessToken() {
  //   let session = new SessionManagement()
  //   let json = {
  //   //  "refresh_token": session.getRefreshToken(),
  //     "client_id": this.client_id,
  //     "client_secret": this.client_secret,
  //     "grant_type": 'refresh_token'
  //   }
  //   const options = {
  //     headers: this.getHeader()
  //   };

  //   return this.http.post<any>(Api.getAccessToken, json);
  // }

  // isValidRefreshToken() {

  //   try {
  //     let session = new SessionManagement()
  //     let decode = new JWTHelper(session.getRefreshToken()).decode()

  //     var currentTimeStamp = Date.parse(new Date().toLocaleString()) / 1000;
  //     // if current date  > token date
  //     if (currentTimeStamp >= decode.exp) {
  //       return false;
  //     }
  //     else {
  //       return true;
  //     }
  //   } catch (error) {
  //     return false;
  //   }

  // }

  isValidAccessToken() {

    try {
      let session = new SessionManagement()
      // let decode = new JWTHelper(session.getAcToken()).decode()
      let token = this.jwtService.decode();

      var currentTimeStamp = Date.parse(new Date().toLocaleString()) / 1000;
      // if current date  > token date
      if (currentTimeStamp >= token.exp) {
        console.log("token expire")
        return false;
      }
      else {
        console.log("token valid")
        return true;
      }
    } catch (error) {
      return false;
    }

  }

  getToken() {
    let session = new SessionManagement();
    return session.getAcToken();
  }

  loginPortal(user: UserModel) {
    const options = {
      headers: this.getHeader()
    };

    let json = {
      "username": user.userName,
      "password": user.password
    }

    return this.http.post<ResponseBody<any>>(Api.loginPortal, json, options);
  }

  getApproveByID(ID: number) {
    return this.http.post<ResponseBody<UserModel>>(Api.getApproveByID, { ID });
  }

  getUserImage(userImage: string) {
    return this.http.get(Api.getUserImage, {
      params: { userImage },
      responseType: 'blob'
    });
  }

}
