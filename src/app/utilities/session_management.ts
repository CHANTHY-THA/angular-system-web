import { Injectable } from '@angular/core';
import { UserModel } from '../model/user.model';

@Injectable({
    providedIn: 'root'
})
export class SessionManagement {

    setLoginSession(user: UserModel) {
        localStorage.setItem("user", JSON.stringify(user))
    }
    getLoginSession() {
        return JSON.parse(localStorage.getItem("user"))
    }

    removeLoginSession() {
        return localStorage.removeItem("user")
    }

    setUID(UID) {
        localStorage.setItem("UID", UID)
    }

    getUID() {
        return localStorage.getItem("UID")
    }

    removeUID() {
        localStorage.removeItem("UID")
    }


    getDoamin() {
        return localStorage.getItem("domain")
    }

    setDomain(val) {
        localStorage.setItem("domain", val)
    }

    // setRefreshToken(token){
    //     localStorage.setItem("refresh_token",token)
    // }

    // getRefreshToken(){
    //    return localStorage.getItem("refresh_token")
    // }

    // removeRefreshToken(){
    //     localStorage.removeItem("refresh_token")
    // }

    // setIsLogout(isLogout){
    //       localStorage.setItem("isLogout",isLogout)
    // }

    // isLogout(){
    //     return localStorage.getItem("isLogout")
    // }

    setAcToken(token) {
        localStorage.setItem("ac_token", token)
    }

    getAcToken() {
        return localStorage.getItem("ac_token")
    }

    removeAcToken() {
        localStorage.removeItem("ac_token")
    }

    // partner portal token
    setAcTokenPortal(token: string): void {
        localStorage.setItem("ac_token_pt", token)
    }

    getAcTokenPortal() {
        return localStorage.getItem("ac_token_pt")
    }

    removeAcTokenPortal() {
        localStorage.removeItem("ac_token_pt")
    }

    getAssetTrackingToken() {
        return localStorage.getItem("assetTrackingToken")
    }

    setAssetTrackingToken(token: string): void {
        localStorage.setItem("assetTrackingToken", token)
    }

    removeAssetTrackingToken(): void {
        localStorage.removeItem("assetTrackingToken")
    }

    // Clear all session data
    clearSession(): void {
        this.removeLoginSession();
        this.removeUID();
        this.removeAcToken();
        this.removeAcTokenPortal();
        this.removeAssetTrackingToken();
    }
}