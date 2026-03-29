import { Component, OnInit, OnDestroy } from '@angular/core';
import { SessionManagement } from '../../utilities/session_management';
import { UserService } from '../../services/user/user.service';
import { Router } from '@angular/router';
import { UserModel } from '../../model/user.model';
import { JWTHelper } from '../../utilities/jwt';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { Messages, Channel, NotificationService } from '../../services/notification/notification.service';
import { StatusCode } from '../../utilities/StatusCode';
import { Criterial } from 'src/app/services/predata/criterial';
import { Permission } from 'src/app/model/permission.model';
import { PredataService } from 'src/app/services/predata/predata.service';
import { PreData } from 'src/app/model/pre.data';
import { catchError, finalize, switchMap } from 'rxjs/operators';
import { EMPTY } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { AlertService } from 'src/app/shared/alert/alert.service';

@Component({
    selector: 'app-login-cmp',
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit, OnDestroy {
    loginForm: FormGroup;
    session = new SessionManagement();
    hide = true;
    permission: Permission;
    expiredUserPassword: PreData[] = [];
    loading = false;
    loginSuccess = false;
    errorMessage = '';

    constructor(
        private readonly formBuilder: FormBuilder,
        private readonly userService: UserService,
        private readonly messageBus: NotificationService,
        private readonly router: Router,
        private readonly jwtService: JWTHelper,
        private readonly predataService: PredataService,
        private readonly alertService: AlertService,
    ) {}

    ngOnInit(): void {
        this.loginForm = this.formBuilder.group({
            username: ['', [Validators.required]],
            password: ['', [Validators.required, Validators.minLength(6)]],
            remember: [false]
        });

        this.session.clearSession();

        const body = document.getElementsByTagName('body')[0];
        body.classList.add('login-page');
        body.classList.add('off-canvas-sidebar');
    }

    ngOnDestroy(): void {
        const body = document.getElementsByTagName('body')[0];
        body.classList.remove('login-page');
        body.classList.remove('off-canvas-sidebar');
    }

    get f() { return this.loginForm.controls; }

    onSubmit(): void {
        if (this.loginForm.invalid) return;

        this.loading = true;
        this.errorMessage = '';

        const { username, password } = this.loginForm.value;
        const payload = { userName: username, password } as UserModel;

        this.userService.login(payload).pipe(
            switchMap(loginRes => {
                if (loginRes.status !== StatusCode.success || !loginRes.body?.length) {
                    throw new Error('Incorrect username or password.');
                }
                const token = loginRes.body[0].access_token;
                this.session.setAcToken(token);
                this.jwtService.setAcToken(token);
                this.session.setUID(this.jwtService.getID());
                return this.userService.findUserByID(this.session.getUID());
            }),
            catchError((err: HttpErrorResponse | Error) => {
                const message = err instanceof HttpErrorResponse
                    ? (err.error?.message ?? err.error?.body?.[0] ?? 'Incorrect username or password.')
                    : (err.message ?? 'Incorrect username or password.');
                this.showError(message);
                return EMPTY;
            }),
            finalize(() => { this.loading = false; })
        ).subscribe({
            next: async (userRes) => {
                const resUser = userRes.body[0] as UserModel;

                if (!resUser) {
                    this.showError('Incorrect username or password.');
                    return;
                }

                const user = this.buildLoginUser(resUser);
                delete user.userName;
                delete user.password;

                this.session.setLoginSession(user);

                const msg = new Messages();
                msg.channel = Channel.login;
                this.messageBus.sendMessage([msg]);

                this.permission = user.group.groupPermission.find(
                    p => p.pageID === Criterial.dashboardID
                );

                const expired = await this.handlePasswordExpiration(resUser);
                if (expired) return;

                this.loginSuccess = true;
                this.alertService.success('Login successful! Welcome back.', { duration: 2500, position: 'top-right' });
                this.router.navigate(this.permission?.isView ? ['/dashboard'] : ['/']);
            }
        });
    }

    onClickShow(): void {
        this.hide = !this.hide;
    }

    onForgotPassword(): void {
        // TODO: implement forgot password flow
    }

    getExpiredPasswordSetting(): Promise<void> {
        return new Promise(resolve => {
            this.predataService.getPreDefinedsByCriterial(Criterial.users_expired_duration).subscribe(res => {
                if (res.status === StatusCode.success && res.body.length > 0) {
                    this.expiredUserPassword = res.body;
                }
                resolve();
            });
        });
    }

    isPasswordExpired(expirationDate: Date): boolean {
        if (!expirationDate) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const expDate = new Date(expirationDate);
        expDate.setHours(0, 0, 0, 0);
        return today >= expDate;
    }

    private buildLoginUser(resUser: UserModel): UserModel {
        return {
            ...resUser,
            group: {
                ...resUser.group,
                groupPermission: resUser.group.groupPermission.filter(p => p.isView)
            }
        } as UserModel;
    }

    private async handlePasswordExpiration(resUser: UserModel): Promise<boolean> {
        await this.getExpiredPasswordSetting();

        if (!resUser.expirationDate || resUser.neverExpiredPassword) return false;

        const duration = Number(this.expiredUserPassword[0]?.value || 0);
        const expirationDate = new Date(resUser.expirationDate);
        expirationDate.setDate(expirationDate.getDate() + duration);

        if (this.isPasswordExpired(expirationDate)) {
            this.alertService.warning('Your password is expired, please change your password!', { duration: 5000, position: 'top-center' });
            this.router.navigate(['/pages/user-password']);
            return true;
        }

        return false;
    }

    private showError(message: string): void {
        this.errorMessage = message;
    }
}
