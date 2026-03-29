import { Injectable } from "@angular/core";
import * as jwt_decode from "jwt-decode";

@Injectable({
   providedIn: 'root'
})
export class JWTHelper {
   token: any
   constructor() {
      // this.token = token
   }

   setAcToken(token) {
      this.token = token;
   }

   decode() {
      return jwt_decode(this.token);
   }

   getID() {
      let decode = jwt_decode(this.token)
      return decode ? decode.id : null;
   }

   isTokenExpired(token) {
      let expiredToken: boolean;
      try {
         let decode = jwt_decode(token)
         expiredToken = Date.now() >= decode.exp * 1000;

      } catch (e) {
         console.log(e);
      }

      return expiredToken;
   }

}